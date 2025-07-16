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

@Injectable()
export class FileTranslationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coreConfigService: CoreConfigService,
  ) { }

  async getPresignedUrl(body: { filename: string, ext: string, size: number }, user_id: number) {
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

  async translateFromS3(body: CreateFileTranslationDto, user_id: number) {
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

    const task = await this.prisma.fileTranslationRequest.create({
      data: {
        file_key: body.key,
        project_id: body.project_id,
        created_by: user_id,
        file_name: body.file_name,
        file_path: '',
        source_lang_id: body.source_lang_id,
        target_lang_id: body.target_lang_id,
        prompt_id: body.prompt_id,
        dossier_id: body.dossier_id,
        word_count: body.word_count,
        status: Status_file.UPLOAD,
        progress: 0,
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

    const aiApiUrl = 'http://172.16.17.13:5000/translate/preview';
    let aiResult;
    try {
      const aiRes = await axios.post(aiApiUrl, formData, {
        headers: formData.getHeaders(),
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });
      aiResult = aiRes.data;
    } catch (e) {
      await this.prisma.fileTranslationRequest.update({
        where: { file_key: body.key },
        data: { status: Status_file.ERROR },
      });
      throw new ApiException(
        'AI service error: ' + (e.response?.data?.error || e.message),
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }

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

      await this.prisma.fileTranslationRequest.update({
        where: { translation_request_id: task.translation_request_id },
        data: { status: Status_file.COMPLETED, progress: 100 },
      });
    } else {
      await this.prisma.fileTranslationRequest.update({
        where: { translation_request_id: task.translation_request_id },
        data: { status: Status_file.ERROR },
      });
      throw new ApiException(
        'No translation result from AI',
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }

    return task;
  }
}
