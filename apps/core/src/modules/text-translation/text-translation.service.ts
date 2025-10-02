import { BadRequestException, HttpStatus, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import axios from 'axios';
import { ApiException } from 'libs/utils/exception';
import { AIModelProvider, ErrorCode, Status_text } from 'libs/utils/enum';
import { UserDto } from '../users/dto/user.dto';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { TextTranslationDto } from './dto/text-translation.dto';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { CoreConfigService } from '../config/core-config.service';
import { Prisma } from '@prisma/client';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { AiProviderFactory } from '../AI-model/providers/provider-factory';
import { randomUUID } from 'crypto';

@Injectable()
export class TextTranslationService {
  constructor(
    @Inject('S3_CLIENT') private readonly s3Client: S3Client,
    private readonly prisma: PrismaService,
    private readonly configService: CoreConfigService,
    private readonly aiFactory: AiProviderFactory
  ) { }

  async translationText(body: TextTranslationDto) {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;

    const [dossier, aiModel, sourceLang, targetLang] = await Promise.all([
      body.dossier_id ? this.prisma.dossier.findUnique({
        where: { dossier_id: body.dossier_id },
        select: {
          dossier_id: true,
          dossier_glossaries: {
            where: { deleted_at: null },
            select: {
              glossary: {
                select: {
                  user_glossaries_entries: {
                    where: { deleted_at: null },
                    select: { entry_id: true, original_term: true, translated_term: true }
                  }
                }
              }
            }
          }
        }
      }) : Promise.resolve(null),
      body.ai_module_id ? this.prisma.aIModel.findUnique({
        where: { id: body.ai_module_id },
        select: { id: true, api_key: true, custom_endPoint: true, temperature: true, top_p: true, max_token: true, spec: true }
      }) : Promise.resolve(null),
      body.source_lang_id ? this.prisma.language.findUnique({ where: { language_id: body.source_lang_id } }) : Promise.resolve(null),
      this.prisma.language.findUnique({ where: { language_id: body.target_lang_id } }),
    ]);

    if ((!dossier && body.dossier_id) || (!aiModel && body.ai_module_id) || (!sourceLang && body.source_lang_id) || !targetLang) {
      throw new NotFoundException('dossier or aiModel or source_lang or target_lang not found');
    }
    if ((!sourceLang?.language_code && body.source_lang_id) || !targetLang.language_code) {
      throw new BadRequestException('source/target language_code is missing');
    }

    const glossary: Record<string, string> = Object.fromEntries(
      (dossier?.dossier_glossaries ?? [])
        .flatMap(item => item.glossary.user_glossaries_entries ?? [])
        .map(item => [item.original_term, item.translated_term] as const)
    );

    let result: any;
    let aiRes: any;
    let time_taken;

    if (aiModel) {
      const t0 = Date.now();
      const provider = aiModel.spec?.provider as AIModelProvider || '';
      const name_model = aiModel.spec?.name_model;
      const apiKey = aiModel.api_key;
      const custom_endPoint = aiModel.custom_endPoint || '';

      const translator = this.aiFactory.get(provider);
      const out = await translator.translateText({
        apiKey,
        name_model,
        custom_endPoint,
        text: body.text || '',
        sourceLang: sourceLang?.language_code || 'auto',
        targetLang: targetLang.language_code,
        glossary,
        prompt_text: body.prompt_text,
        temperature: Number(aiModel.temperature ?? 0.2),
        top_p: Number(aiModel.top_p ?? 0.9),
        max_token: Number(aiModel.max_token ?? 512),
      });

      result = {
        req_id: randomUUID(),
        text: [{ translated: out.translated_text }],
      };
      time_taken = Date.now() - t0;
    }
    else {
      const formData = require('form-data');
      const form = new formData();
      form.append('plain_txt', body.text ?? '');
      form.append('dictionary', JSON.stringify(glossary) ?? {});
      form.append('file_lang', sourceLang?.language_code ?? 'auto');
      form.append('dest_lang', targetLang.language_code);
      if (body.prompt_text) form.append('custom_prompt', body.prompt_text);
      if (body.description) form.append('project_describe', body.description);

      try {
        aiRes = await axios.post(
          `${this.configService.api.apiBaseUrlAiTranslation}/translate/preview`,
          form,
          { headers: form.getHeaders(), maxContentLength: Infinity, maxBodyLength: Infinity }
        );
      } catch (e: any) {
        const status = e?.response?.status;
        if (status) {
          throw new ServiceUnavailableException(`AI translation service error: ${status}`);
        }
        throw new ServiceUnavailableException('AI translation service unreachable');
      }
      result = aiRes?.data?.result;
      time_taken = aiRes?.data?.time_taken;
    }

    if (!result || !result.req_id || !Array.isArray(result.text) || !result.text[0]?.translated) {
      throw new ServiceUnavailableException('AI response malformed');
    }

    try {
      await this.prisma.translationTextRequest.create({
        data: {
          user_id,
          source_lang_id: sourceLang?.language_id ?? null,
          target_lang_id: targetLang.language_id,
          req_id: result.req_id,
          source_text: body.text,
          translated_text: result.text[0].translated,
          project_id: body.project_id,
          ai_model_id: aiModel?.id,
          dossier_id: dossier?.dossier_id,
          status: Status_text.COMPLETED,
        },
      });

      return { result, time_taken };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') {
          throw new BadRequestException('Duplicate req_id');
        }
        if (e.code === 'P2003') {
          throw new BadRequestException('Foreign key constraint failed');
        }
        if (e.code === 'P2025') {
          throw new NotFoundException('Record not found');
        }
      }
      throw e;
    }
  }

  async getListAll() {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const language = await this.prisma.language.findMany();
    const dossier = await this.prisma.dossier.findMany({
      where: {
        OR: [
          { DossierMember: { some: { user_id: user_id, deleted_at: null } } },
          { created_by: user_id, }
        ],
        deleted_at: null,
      }
    });
    const aiModel = await this.prisma.aIModel.findMany({
      where: { deleted_at: null, is_active: true },
      include: { spec: true }
    });

    return {
      language: language.map((item) => {
        return {
          language_id: item.language_id,
          language_code: item.language_code,
        }
      }),
      dossier: dossier.map((item) => {
        return {
          dossier_id: item.dossier_id,
          dossier_name: item.dossier_name
        }
      }),
      aiModel: aiModel.map((item) => {
        return {
          id: item.id,
          name_model: item.spec?.name_model
        }
      })
    };
  }

  async getListHistory() {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const translationTextHistory = await this.prisma.translationTextRequest.findMany({
      where: {
        user_id: user_id,
        status: Status_text.COMPLETED,
        deleted_at: null,
      },
      include: {
        source_lang: true,
        target_lang: true,
      }
    });

    return translationTextHistory.map((item) => {
      return {
        text_request_id: item.text_request_id,
        req_id: item.req_id,
        source_lang: item.source_lang?.language_code,
        target_lang: item.target_lang.language_code,
        source_text: item.source_text,
        translated_text: item.translated_text,
        created_at: item.created_at,
      }
    });
  }

  async deleteAllHistory() {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    return await this.prisma.translationTextRequest.updateMany({
      where: {
        user_id: user_id,
        deleted_at: null
      },
      data: {
        deleted_at: new Date()
      }
    });
  }

  async deleteOneHistory(id: number) {
    return await this.prisma.translationTextRequest.update({
      where: { text_request_id: id },
      data: {
        deleted_at: new Date()
      }
    });
  }

  async exportDocx(text: string) {
    try {
      if (!text || !text.trim()) {
        throw new Error("Text is required");
      }

      const lines = text.split(/\r?\n/);
      const paragraphs: Paragraph[] = lines.map(
        (line) =>
          new Paragraph({
            children: [new TextRun({ text: line, size: 28 })],
          })
      );

      const doc = new Document({
        sections: [
          {
            children: [
              ...paragraphs,
            ],
          },
        ],
      });

      const buffer = await Packer.toBuffer(doc);

      const fileName = `Translation-text-${Date.now()}.docx`;
      const s3Key = `exports/${fileName}`;

      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.configService.aws.awsBucket,
          Key: s3Key,
          Body: buffer,
          ContentType:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        })
      );

      const signedUrl = await getSignedUrl(
        this.s3Client,
        new GetObjectCommand({
          Bucket: this.configService.aws.awsBucket,
          Key: s3Key,
          ResponseContentType:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          ResponseContentDisposition: `attachment; filename="${fileName}"`,
        }),
        { expiresIn: 3600 }
      );

      return {
        message: `Successfully uploaded file to S3 key: ${s3Key}`,
        signedUrl,
      };
    } catch (error: any) {
      throw new ApiException(
        error?.message || "Export failed",
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT
      );
    }
  }
}
