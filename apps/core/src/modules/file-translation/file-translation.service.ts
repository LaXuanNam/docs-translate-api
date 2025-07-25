import { HttpStatus, Injectable } from '@nestjs/common';
import { CreateFileTranslationDto } from './dto/create-file-translation.dto';
import { UpdateFileTranslationDto } from './dto/update-file-translation.dto';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';
import { ErrorCode, Status_file } from 'libs/utils/enum';
import axios from 'axios';
import { Segment } from 'libs/utils/type';
import { ApiException } from 'libs/utils/exception';
import { CoreConfigService } from '../config/core-config.service';
import { lookup } from 'mime-types';
import { Readable } from 'stream';
import { EditFileTranslateDto } from './dto/edit-file-translation.dto';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { UserDto } from '../users/dto/user.dto';

@Injectable()
export class FileTranslationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coreConfigService: CoreConfigService,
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
    const s3 = new S3Client({ region: this.coreConfigService.aws.awsRegion });
    const command = new GetObjectCommand({
      Bucket: this.coreConfigService.aws.awsBucket,
      Key: body.key,
    });
    const response = await s3.send(command);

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

    const prompt = await this.prisma.prompt.create({
      data: {
        prompt_name: '',
        prompt_text: body.prompt_text,
        created_by: user_id
      }
    });

    let task = await this.prisma.fileTranslationRequest.create({
      data: {
        file_key: body.key,
        project_id: body.project_id,
        created_by: user_id,
        file_name: body.file_name,
        file_path: '',
        source_lang_id: body.source_lang_id,
        target_lang_id: body.target_lang_id,
        prompt_id: prompt.prompt_id,
        dossier_id: body.dossier_id,
        ai_model_id: body.ai_module_id,
        word_count: 0,
        status: body.status == null ? Status_file.UPLOAD : Status_file.DRAFT,
        progress: 0,
        size: body.size,
        req_id: '',
        expiresAt: body.status != null ? new Date(Date.now() + 60 * 60 * 1000) : null,
      },
    });

    const source_lang_code = await this.prisma.language.findUnique({ where: { language_id: body.source_lang_id } });
    const target_lang_code = await this.prisma.language.findUnique({ where: { language_id: body.target_lang_id } });

    const FormData = require('form-data');
    const formData = new FormData();
    formData.append('file', buffer, { filename: body.file_name });
    formData.append('req_id', body.key);
    formData.append('file_lang', source_lang_code?.language_code || 'auto');
    formData.append('dest_lang', target_lang_code?.language_code || 'vi');
    formData.append('custom_prompt', target_lang_code?.language_code || 'vi');

    const aiApiUrl = 'http://172.16.16.252:5001/translate/preview';
    let aiResult;
    try {
      const aiRes = await axios.post(aiApiUrl, formData, {
        headers: formData.getHeaders(),
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });
      aiResult = aiRes.data;
    } catch (e) {
      task = await this.prisma.fileTranslationRequest.update({
        where: { file_key: body.key },
        data: { status: Status_file.ERROR, progress: 0 },
      });
      throw new ApiException(
        'AI service error: ' + (e.response?.data?.error || e.message),
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }

    let exportResult;
    if (aiResult && aiResult.result && aiResult.result.text) {
      const text: Segment[] = aiResult.result.text;
      const segments = text.map((seg, idx) => ({
        translation_request_id: task.translation_request_id,
        segment_order: idx,
        source_text: seg.original,
        translated_text: seg.translated,
        is_edited: false,
        edited_by: null,
      }));
      await this.prisma.fileTranslationResult.createMany({ data: segments });

      try {
        const exportRes = await axios.post('http://172.16.16.252:5001/translate/export', {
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
          status: body.status == null ? Status_file.COMPLETED : Status_file.DRAFT,
          progress: 100, req_id: aiResult.result.req_id,
          file_path: exportResult.s3_url,
          word_count: text.length
        },
      });
      await this.prisma.translationTextRequest.updateMany({
        where: {
          user_id: user_id,
          deleted_at: null,
          expiresAt: { gt: new Date() }
        },
        data: {
          expiresAt: new Date(Date.now() + 60 * 60 * 1000)
        }
      })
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
      message: exportResult.message
    };
  }

  async getListAll() {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const language = await this.prisma.language.findMany();
    const dossier = await this.prisma.dossier.findMany({ where: { created_by: user_id, deleted_at: null } });
    const aiModel = await this.prisma.aIModel.findMany({ where: { deleted_at: null } });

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
          name_model: item.name_model
        }
      })
    };
  }

  async getAllFileUpload() {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const file = await this.prisma.fileTranslationRequest.findMany({
      where: { created_by: user_id, deleted_at: null },
      include: {
        source_lang: true,
        target_lang: true,
        dossier: true,
        aIModel: true
      }
    });

    return file.map((item) => {
      return {
        file_name: item.file_name,
        file_path: item.file_path,
        source_lang: item.source_lang.language_code,
        target_lang: item.target_lang.language_code,
        dossier_name: item.dossier?.dossier_name,
        aiModel_name: item.aIModel?.name_model,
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

    let exportResdata;
    try {
      const exportRes = await axios.post('http://172.16.16.252:5001/translate/export', {
        file_name: 'translation-' + body.file_name,
        translated: body.translated,
        lang: body.lang,
        is_new_api: body.is_new_api,
      });
      exportResdata = exportRes.data;
    } catch (e) {
      throw new ApiException(
        'Export service error: ' + (e.response?.data?.error || e.message),
        HttpStatus.INTERNAL_SERVER_ERROR,
        ErrorCode.INVALID_INPUT,
      );
    }
    if (exportResdata.s3_url) {
      await this.prisma.fileTranslationRequest.update({
        where: { translation_request_id: translationRequestId },
        data: { file_path: exportResdata.s3_url },
      });
    }
    return exportResdata;
  }

  async showFile(id: number) {
    const file = await this.prisma.fileTranslationRequest.findUnique({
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
    })
    return { ...file, result };
  }

  async deleteFile(id: number) {
    return await this.prisma.fileTranslationRequest.update({
      where: { translation_request_id: id },
      data: { deleted_at: new Date() },
    });
  }
}
