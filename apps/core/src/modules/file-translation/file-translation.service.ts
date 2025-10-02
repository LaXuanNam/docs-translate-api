import { BadRequestException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { CreateFileTranslationDto } from './dto/create-file-translation.dto';
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';
import { AIModelProvider, ErrorCode, Status_file } from 'libs/utils/enum';
import axios from 'axios';
import { AnySeg, Segment, SegmentPDF } from 'libs/utils/type';
import { ApiException } from 'libs/utils/exception';
import { CoreConfigService } from '../config/core-config.service';
import { lookup } from 'mime-types';
import { Readable } from 'stream';
import { EditFileTranslateDto } from './dto/edit-file-translation.dto';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { UserDto } from '../users/dto/user.dto';
import { TextTranslationService } from '../text-translation/text-translation.service';
import { AiProviderFactory } from '../AI-model/providers/provider-factory';
import * as mammoth from 'mammoth';
import { filterTM, htmlToPlainParagraphs, splitIntoBlocks } from './utils/text-utils';
import { Document, Packer, Paragraph, TextRun, PageOrientation } from 'docx';
import path from 'path';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { PDFDocument } from 'pdf-lib';

@Injectable()
export class FileTranslationService {
  constructor(
    @Inject('S3_CLIENT') private readonly s3: S3Client,
    private readonly prisma: PrismaService,
    private readonly coreConfigService: CoreConfigService,
    private readonly textTranslationService: TextTranslationService,
    private readonly aiFactory: AiProviderFactory,
  ) { }

  async getPresignedUrl(body: { filename: string, ext: string }) {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const s3 = new S3Client({
      region: this.coreConfigService.aws.awsRegion,
      credentials: {
        accessKeyId: this.coreConfigService.aws.awsAccessKeyId,
        secretAccessKey: this.coreConfigService.aws.awsSecretAccessKey
      }
    });
    const cleanExt = body.ext.replace(/^\./, '');
    const key = `uploads/${uuidv4()}.${cleanExt}`;
    const contentType = lookup(body.ext) || 'application/octet-stream';
    const command = new PutObjectCommand({
      Bucket: this.coreConfigService.aws.awsBucket,
      Key: key,
      ContentType: contentType,
      Metadata: {
        uploaded_by: user_id.toString(),
        originalname: body.filename,
      }
    })

    const presignedUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

    return {
      presignedUrl,
      key,
      contentType
    }
  }

  async translateFromS3(body: CreateFileTranslationDto) {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;

    let aiModel: any = null;
    if (body.ai_module_id) {
      aiModel = await this.prisma.aIModel.findUnique({ where: { id: body.ai_module_id }, include: { spec: true } });
      if (!aiModel) {
        throw new ApiException('ai_model not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
      }
    }

    const s3 = new S3Client({ region: this.coreConfigService.aws.awsRegion });
    const command = new GetObjectCommand({
      Bucket: this.coreConfigService.aws.awsBucket,
      Key: body.key,
    });
    const response = await s3.send(command);
    const originalMime = response.ContentType || lookup(body.file_name) || 'application/octet-stream';
    const stream = response.Body as Readable;
    if (!stream) {
      throw new ApiException(
        'File not foundS3 response body is undefined or not a stream',
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT
      );
    }

    const chucks = [];
    for await (let chunk of stream) {
      chucks.push(chunk);
    }
    const buffer = Buffer.concat(chucks);

    const source_lang_code = body.source_lang_id ? await this.prisma.language.findUnique({ where: { language_id: body.source_lang_id } }) : null;
    const target_lang_code = await this.prisma.language.findUnique({ where: { language_id: body.target_lang_id } });

    if (!source_lang_code && body.source_lang_id) throw new ApiException('source_lang not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
    if (!target_lang_code) throw new ApiException('target_lang not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);

    const dossier = body.dossier_id
      ? await this.prisma.dossier.findUnique({
        where: { dossier_id: body.dossier_id },
        select: {
          dossier_id: true,
          dossier_tms: {
            where: { deleted_at: null },
            select: {
              translation_memory: {
                select: {
                  entries: {
                    where: { deleted_at: null },
                    select: { entry_id: true, source_text: true, target_text: true }
                  }
                }
              }
            }
          },
        }
      })
      : null;

    if (!dossier && body.dossier_id) throw new ApiException('dossier not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);

    const tm: Record<string, string> = Object.fromEntries(
      (dossier?.dossier_tms ?? [])
        .flatMap(item => item.translation_memory.entries ?? [])
        .map(item => [item.source_text, item.target_text] as const)
    );

    const reqId = crypto.randomUUID();
    let task = await this.prisma.fileTranslationRequest.create({
      data: {
        file_key: body.key,
        project_id: body.project_id,
        created_by: user_id,
        file_name: body.file_name,
        file_path: '',
        source_lang_id: body.source_lang_id,
        target_lang_id: body.target_lang_id,
        dossier_id: dossier ? dossier.dossier_id : null,
        ai_model_id: body.ai_module_id ?? null,
        word_count: 0,
        status: body.status,
        progress: 0,
        size: body.size,
        req_id: reqId,
        prompt_text: body.prompt_text || null,
      },
    });

    if (aiModel) {
      if (aiModel?.spec?.provider === AIModelProvider.Google) {
        const translator = this.aiFactory.get(AIModelProvider.Google);
        const isPdf = originalMime === 'application/pdf';
        const isDocx = originalMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        const isDoc = originalMime === 'application/msword';
        const isText = String(originalMime).startsWith('text/');
        let segments: Segment[] = [];

        if (isPdf) {
          const t0 = Date.now();
          const out = await (translator as any).translateFile({
            apiKey: aiModel.api_key,
            name_model: aiModel.spec.name_model,
            custom_endPoint: aiModel.custom_endPoint,
            buffer,
            filename: body.file_name,
            mimeType: 'application/pdf',
            sourceLang: source_lang_code?.language_code || 'auto',
            targetLang: target_lang_code.language_code,
            translation_memory: tm,
            prompt_text: body.prompt_text,
            temperature: aiModel.temperature ?? 0.2,
            top_p: aiModel.top_p ?? 0.9,
            max_token: aiModel.max_token ?? 4096,
          });
          segments = out.segments.map((s: Segment, i: number) => ({
            key: s.key || `__TRANS_${i}__`,
            original: s.original || '',
            translated: s.translated || '',
          }));

          return await this.finishAndExport(task, segments, body.file_name, target_lang_code.language_code, Date.now() - t0);
        }

        if (isDocx || isText) {
          let plain = '';
          if (isDocx) {
            const { value: html } = await mammoth.convertToHtml({ buffer });
            plain = htmlToPlainParagraphs(html);
          } else {
            plain = buffer.toString('utf8');
          }

          const blocks = splitIntoBlocks(plain);
          const t0 = Date.now();
          const joined = blocks.map((b, i) => `#SEG ${i}\n${b}`).join('\n\n-----SEG-DELIM-----\n\n');
          const jsonPrompt = [
            '#DOCX_JSON',
            `Prompt: ${body.prompt_text || ''} Additional instructions (MUST NOT override language direction or glossary rules)`,
            'Return ONLY a JSON array of {"key","original","translated"}; no markdown, no extra text.',
            'Keys start at __TRANS_0__ and increment by 1 with no gaps.',
            'Use translation memory strictly when phrases match.',
            'Preserve the order of segments as they appear.',
          ].filter(Boolean).join('\n');

          const out = await translator.translateText({
            apiKey: aiModel.api_key,
            name_model: aiModel.spec.name_model,
            custom_endPoint: aiModel.custom_endPoint,
            text: joined,
            sourceLang: source_lang_code?.language_code || 'auto',
            targetLang: target_lang_code.language_code,
            glossary: tm,
            prompt_text: jsonPrompt,
            temperature: aiModel.temperature ?? 0.2,
            top_p: aiModel.top_p ?? 0.9,
            max_token: aiModel.max_token ?? 4096,
          });

          let items: Array<{ key: string; original: string; translated: string }>;
          try {
            items = JSON.parse(out.translated_text || '[]');
          } catch {
            throw new ApiException('Model returned invalid JSON for DOCX.', HttpStatus.BAD_GATEWAY, ErrorCode.INVALID_INPUT);
          }

          segments = blocks.flatMap((orig, i) => {
            const t = items[i]?.translated?.trim();
            if (!t) return [];
            return [{
              key: items[i]?.key ?? `__TRANS_${i}__`,
              original: orig,
              translated: t,
            }];
          });

          return await this.finishAndExport(task, segments, body.file_name, target_lang_code.language_code, Date.now() - t0);
        }

        if (isDoc) {
          throw new ApiException('Unsupported .doc. Please upload DOCX/PDF or TXT.', HttpStatus.UNSUPPORTED_MEDIA_TYPE, ErrorCode.INVALID_INPUT);
        }

        throw new ApiException(`Unsupported mime: ${originalMime}`, HttpStatus.UNSUPPORTED_MEDIA_TYPE, ErrorCode.INVALID_INPUT);
      }
      else {
        throw new ApiException('Only Google/Gemini is supported for file translation in this mode.', HttpStatus.BAD_REQUEST, ErrorCode.INVALID_INPUT);
      }
    } else {
      const FormData = require('form-data');
      const formData = new FormData();
      formData.append('file', buffer, { filename: body.file_name });
      formData.append('translation_memory', JSON.stringify(tm) ?? {});
      formData.append('file_lang', source_lang_code?.language_code ?? 'auto');
      formData.append('dest_lang', target_lang_code?.language_code ?? 'vi');
      if (body.prompt_text) formData.append('custom_prompt', body.prompt_text);
      if (body.description) formData.append('project_describe', body.description);

      const aiApiUrl = `${this.coreConfigService.api.apiBaseUrlAiTranslation}/translate/preview`;
      let aiResult;
      try {
        const aiRes = await axios.post(aiApiUrl, formData, {
          headers: formData.getHeaders(),
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
        });
        aiResult = aiRes.data;

      } catch (e) {
        throw new ApiException(
          'AI service error: ' + (e.response?.data?.error || e.message),
          HttpStatus.NOT_FOUND,
          ErrorCode.INVALID_INPUT,
        );
      }

      let exportResult;
      if (aiResult && aiResult.result && aiResult.result.text) {
        const text = aiResult.result.text as AnySeg[];
        const segments = text.map((seg, idx) => {
          const { source, target } = this.extractTexts(seg);
          return {
            translation_request_id: task.translation_request_id,
            segment_order: idx,
            source_text: source,
            translated_text: target,
            is_edited: false,
            edited_by: null,
          }
        });

        await this.prisma.fileTranslationResult.createMany({ data: segments });

        try {
          const exportRes = await axios.post(`${this.coreConfigService.api.apiBaseUrlAiTranslation}/translate/export`, {
            file_name: 'translation-' + body.file_name,
            translated: aiResult.result,
            lang: target_lang_code?.language_code,
            is_new_api: false,
          });
          exportResult = exportRes.data;
        } catch (e) {
          throw new ApiException(
            'Export service error: ' + (e.response?.data?.error || e.message),
            HttpStatus.INTERNAL_SERVER_ERROR,
            ErrorCode.INVALID_INPUT,
          );
        }

        task = await this.prisma.fileTranslationRequest.update({
          where: { translation_request_id: task.translation_request_id },
          data: {
            req_id: aiResult.result.req_id,
            status: Status_file.COMPLETED,
            progress: 100,
            file_path: exportResult.s3_url,
            word_count: text.length
          },
        });
      } else {
        task = await this.prisma.fileTranslationRequest.update({
          where: { translation_request_id: task.translation_request_id },
          data: { status: Status_file.ERROR, progress: 0 },
        });
        throw new ApiException(
          'No translation result from AI',
          HttpStatus.NOT_FOUND,
          ErrorCode.INVALID_INPUT,
        );
      }
      return {
        ...task,
        text: aiResult.result.text,
        time_taken: aiResult.time_taken,
        message: exportResult.message
      };
    }
  }

  private async finishAndExport(task: any, segments: Segment[], fileName: string, targetLangCode: string, timeTakenMs?: number) {
    if (segments.length) {
      await this.prisma.fileTranslationResult.createMany({
        data: segments.map((seg, idx) => ({
          translation_request_id: task.translation_request_id,
          segment_order: idx,
          source_text: seg.original,
          translated_text: seg.translated,
          is_edited: false,
          edited_by: null,
        })),
      });
    }

    const paragraphs: Paragraph[] = segments.map((seg, i) => {
      const key = seg.key && seg.key.trim().length ? seg.key.trim() : `__TRANS_${i}__`;
      return new Paragraph({
        children: [new TextRun({ text: `{${key}}` })],
      });
    });

    const templateDoc = new Document({
      styles: {
        default: {
          document: {
            run: {
              size: 28,
              font: 'Times New Roman',
            },
            paragraph: {
              spacing: { line: 360, before: 120, after: 120 },
            },
          },
        },
      },
      sections: [{
        properties: {
          page: {
            size: { width: Math.round(8.27 * 1440), height: Math.round(11.69 * 1440), orientation: PageOrientation.PORTRAIT },
            margin: {
              top: Math.round(1 * 1440),
              right: Math.round(0.79 * 1440),
              bottom: Math.round(1 * 1440),
              left: Math.round(0.79 * 1440),
            },
          },
        },
        children: paragraphs,
      }],
    });

    const templateBuf = await Packer.toBuffer(templateDoc);

    const data: Record<string, string> = {};
    segments.forEach((seg, i) => {
      const k = seg.key;
      data[k] = (seg.translated ?? '').replace(/\r\n/g, '\n');
    });

    let outBuf: Buffer;
    try {
      const zip = new PizZip(templateBuf);
      const docx = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
        nullGetter: () => '',
      });
      docx.render(data);
      outBuf = docx.getZip().generate({ type: 'nodebuffer' });
    } catch (e: any) {
      throw new Error(`Render DOCX failed: ${e?.message || e}`);
    }

    const bucket = this.coreConfigService.aws.awsBucket;
    const region = this.coreConfigService.aws.awsRegion;
    const contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    const base = path.basename(fileName, path.extname(fileName));
    const downloadName = `translation-${base}.docx`;
    const outKey = `translated/${task.req_id}.docx`;

    const asciiFallback = downloadName.replace(/[^\x20-\x7E]/g, '_');
    const contentDisposition = `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(downloadName)}`;

    const s3 = new S3Client({ region });
    const put = new PutObjectCommand({
      Bucket: bucket,
      Key: outKey,
      Body: outBuf,
      ContentType: contentType,
      ContentDisposition: contentDisposition,
      Metadata: {
        req_id: task.req_id || '',
        target_lang: targetLangCode || '',
        request_id: task.req_id || '',
        original_file: encodeURIComponent(fileName) || '',
        template: 'placeholders',
      },
    });
    await s3.send(put);

    const host = region === "us-east-1" ? "s3.amazonaws.com" : `s3.${region}.amazonaws.com`;
    const keyEscaped = outKey.split("/").map(encodeURIComponent).join("/");
    const publicUrl = `https://${bucket}.${host}/${keyEscaped}`;

    const updated = await this.prisma.fileTranslationRequest.update({
      where: { translation_request_id: task.translation_request_id },
      data: {
        status: Status_file.COMPLETED,
        progress: 100,
        file_path: publicUrl,
        word_count: segments.length,
        file_key: outKey,
        file_name: downloadName
      },
    });

    return {
      result: { req_id: task.req_id, text: segments, img_text: [] },
      time_taken: String(timeTakenMs ?? 0),
      file_url: publicUrl,
      message: 'Exported to S3 as Markdown',
      ...updated,
    };
  }

  private isPDF(seg: AnySeg): seg is SegmentPDF {
    return typeof (seg as any)?.original === 'object' && !!(seg as any)?.original?.text;
  }

  private extractTexts(seg: AnySeg) {
    return this.isPDF(seg)
      ? { source: seg.original?.text ?? '', target: seg.translated?.text ?? '' }
      : { source: (seg as Segment).original ?? '', target: (seg as Segment).translated ?? '' };
  }

  private getExt(nameOrKey: string) {
    const base = nameOrKey.split('?')[0].split('#')[0];
    return path.extname(base).slice(1).toLowerCase();
  }

  private async streamToBuffer(stream: Readable): Promise<Buffer> {
    const chunks: Uint8Array[] = [];
    for await (const chunk of stream) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    return Buffer.concat(chunks);
  }

  private bufferToUint8Array(buf: Buffer): Uint8Array {
    return Uint8Array.from(buf);
  }

  async getListAll() {
    return this.textTranslationService.getListAll();
  }

  async getAllFileUpload() {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const file = await this.prisma.fileTranslationRequest.findMany({
      where: { created_by: user_id, deleted_at: null, status: { not: Status_file.ERROR } },
      include: {
        source_lang: true,
        target_lang: true,
        dossier: true,
        aIModel: {
          select: {
            spec: true
          }
        }
      }
    });

    return file.map((item) => {
      return {
        translation_request_id: item.translation_request_id,
        file_name: item.file_name,
        file_path: item.file_path,
        source_lang: item.source_lang?.language_code,
        target_lang: item.target_lang.language_code,
        dossier_name: item.dossier?.dossier_name,
        aiModel_name: item.aIModel?.spec?.name_model,
        status: item.status,
        size: item.size,
        created_at: item.created_at,
        updated_at: item.updated_at
      }
    })
  }

  async editTranslation(body: EditFileTranslateDto) {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const fileTranslationRequest = await this.prisma.fileTranslationRequest.findUnique({
      where: { req_id: body.translated.req_id }
    });
    if (!fileTranslationRequest) {
      throw new ApiException(
        'No translation request',
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }

    const translationRequestId = fileTranslationRequest.translation_request_id;
    for (const segment of body.translated.text) {
      await this.prisma.fileTranslationResult.updateMany({
        where: {
          translation_request_id: translationRequestId,
          segment_order: parseInt(segment.key.replace("__TRANS_", "").replace("__", "")),
        },
        data: {
          source_text: segment.original,
          translated_text: segment.translated,
          is_edited: true,
          edited_by: user_id,
        }
      });
    }

    let exportResData;
    if (!fileTranslationRequest.ai_model_id) {
      let dataExport = [];
      if (this.getExt(fileTranslationRequest.file_name) === 'docx') {
        for (const segment of body.translated.text) {
          dataExport.push({
            key: segment.key,
            original: segment.original,
            translated: segment.translated,
          });
        }
      } else if (this.getExt(fileTranslationRequest.file_name) === 'pdf') {
        for (const segment of body.translated.text) {
          dataExport.push({
            key: segment.key,
            original: {
              type: "text",
              text: segment.original,
            },
            translated: {
              type: "text",
              text: segment.translated,
            },
          });
        }
      }
      try {
        const exportRes = await axios.post(`${this.coreConfigService.api.apiBaseUrlAiTranslation}/translate/export`, {
          file_name: 'translation-' + body.file_name,
          translated: {
            req_id: body.translated.req_id,
            text: dataExport,
            img_text: [],
          },
          lang: body.lang,
          is_new_api: body.is_new_api,
        });
        exportResData = exportRes.data;
      } catch (e) {
        throw new ApiException(
          'Export service AI error: ' + (e.response?.data?.error || e.message),
          HttpStatus.INTERNAL_SERVER_ERROR,
          ErrorCode.INVALID_INPUT,
        );
      }
    } else {
      const t0 = Date.now();
      const head = await this.s3.send(new HeadObjectCommand({
        Bucket: this.coreConfigService.aws.awsBucket,
        Key: fileTranslationRequest.file_key,
      }));
      const getRes = await this.s3.send(new GetObjectCommand({
        Bucket: this.coreConfigService.aws.awsBucket,
        Key: fileTranslationRequest.file_key,
      }));

      if (!getRes.Body || !(getRes.Body instanceof Readable)) {
        throw new ApiException(
          'Cannot read file from S3',
          HttpStatus.INTERNAL_SERVER_ERROR,
          ErrorCode.INVALID_INPUT
        );
      }
      const buf = await this.streamToBuffer(getRes.Body);
      const isZip = buf.length >= 2 && buf.subarray(0, 2).toString('binary') === 'PK';
      const isPdf = buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
      const mime = (head.ContentType || '').toLowerCase();

      let route: 'docx' | 'pdf';
      if (isZip) route = 'docx';
      else if (isPdf) route = 'pdf';
      else if (mime.includes('officedocument.wordprocessingml.document')) route = 'docx';
      else if (mime === 'application/pdf') route = 'pdf';
      else {
        const head10 = buf.subarray(0, 10).toString('ascii');
        throw new BadRequestException(`Unrecognized file bytes. header="${head10}", mime="${mime}"`);
      }

      const rows = await this.prisma.fileTranslationResult.findMany({
        where: { translation_request_id: translationRequestId },
        orderBy: { segment_order: 'asc' },
      })
      const data = rows.reduce((acc, r) => {
        const k = `__TRANS_${r.segment_order}__`;
        acc[k] = (r.translated_text).trim();
        return acc;
      }, {} as Record<string, string>);

      let out: Buffer;
      let outMime: string;
      let desiredExt: 'docx' | 'pdf';
      const bin = this.bufferToUint8Array(buf);
      if (route === 'docx') {
        try {
          const zip = new PizZip(bin);
          const doc = new Docxtemplater(zip, {
            paragraphLoop: true,
            linebreaks: true,
            nullGetter: () => ''
          });
          doc.render(data);
          out = doc.getZip().generate({ type: 'nodebuffer' });
          outMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          desiredExt = 'docx';
        } catch (e: any) {
          throw new BadRequestException(`Error render docx: ${e.message || e}`);
        }
      } else if (route === 'pdf') {
        try {
          const pdfDoc = await PDFDocument.load(bin, { updateMetadata: false });
          const form = pdfDoc.getForm();

          const formFields = form.getFields();
          if (!formFields.length) {
            throw new BadRequestException(
              'PDF does not have AcroForm fields to fill. Please add a Text Field named __TRANS_<order>__ to the PDF.'
            );
          }

          for (const [k, v] of Object.entries(data)) {
            try { form.getTextField(k).setText(v ?? ''); } catch { }
          }

          form.flatten();
          out = Buffer.from(await pdfDoc.save());
          outMime = 'application/pdf';
          desiredExt = 'pdf';
        } catch (error) {
          throw new BadRequestException(`Error render pdf: ${error.message || error}`);
        }
      } else {
        throw new BadRequestException(`Unsupported file type: ${route}`);
      }

      const reqId = fileTranslationRequest.req_id;
      const targetKey = `translated/${reqId}.${desiredExt}`;

      const base = path.basename(fileTranslationRequest.file_name, path.extname(fileTranslationRequest.file_name));
      const downloadName = `translation-${base}.${desiredExt}`;
      const ascii = downloadName.replace(/[^\x20-\x7E]/g, '_');
      const contentDisposition = `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(downloadName)}`;

      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.coreConfigService.aws.awsBucket,
          Key: targetKey,
          Body: out,
          ContentType: outMime,
          ContentDisposition: contentDisposition,
          Metadata: { request_id: reqId },
        }),
      );

      const region = this.coreConfigService.aws.awsRegion;
      const host = region === 'us-east-1' ? 's3.amazonaws.com' : `s3.${region}.amazonaws.com`;
      const keyEscaped = targetKey.split('/').map(encodeURIComponent).join('/');
      const publicUrl = `https://${this.coreConfigService.aws.awsBucket}.${host}/${keyEscaped}`;

      await this.prisma.fileTranslationRequest.update({
        where: { translation_request_id: translationRequestId },
        data: {
          file_path: publicUrl,
          file_key: targetKey,
          file_name: downloadName,
        },
      });

      exportResData = {
        s3_url: fileTranslationRequest.file_path,
        message: 'Success',
        time_taken: String(Date.now() - t0),
      }
    }

    if (exportResData.s3_url) {
      await this.prisma.fileTranslationRequest.update({
        where: { translation_request_id: translationRequestId },
        data: { file_path: exportResData.s3_url },
      });
    }
    return exportResData;
  }

  async showFile(id: number) {
    const file = await this.prisma.fileTranslationRequest.findFirst({
      where: { translation_request_id: id, deleted_at: null },
    });
    if (!file) {
      throw new ApiException(
        'No translation request',
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }
    const result = await this.prisma.fileTranslationResult.findMany({
      where: { translation_request_id: file.translation_request_id, deleted_at: null },
      orderBy: { segment_order: 'asc' },
    })
    return { ...file, result };
  }

  async deleteFile(id: number) {
    return await this.prisma.fileTranslationRequest.update({
      where: { translation_request_id: id },
      data: { deleted_at: new Date(), status: Status_file.ERROR },
    });
  }
}
