import { HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import axios from 'axios';
import { ApiException } from 'libs/utils/exception';
import { ErrorCode, Status_text } from 'libs/utils/enum';
import { UserDto } from '../users/dto/user.dto';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { TextTranslationDto } from './dto/text-translation.dto';
import { Response } from 'express';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { CoreConfigService } from '../config/core-config.service';

@Injectable()
export class TextTranslationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: CoreConfigService
  ) { }

  async translationText(body: TextTranslationDto) {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const dossier = await this.prisma.dossier.findUnique({ where: { dossier_id: body.dossier_id } });
    const aiModel = await this.prisma.aIModel.findUnique({ where: { id: body.ai_module_id } });
    const source_lang = await this.prisma.language.findUnique({ where: { language_id: body.source_lang_id } });
    const target_lang = await this.prisma.language.findUnique({ where: { language_id: body.target_lang_id } });

    if (!dossier || !aiModel || !source_lang || !target_lang) {
      throw new ApiException(
        'dossier or aiModel or source_lang or target_lang not found',
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }

    const formData = require('form-data');
    const form = new formData();
    form.append('plain_txt', body.text);
    form.append('file_lang', source_lang.language_code);
    form.append('dest_lang', target_lang.language_code);
    form.append('custom_prompt', body.prompt_text);

    const aiRes = await axios.post(
      `${this.configService.api.apiBaseUrlAiText}/translate/preview`,
      form,
      {
        headers: form.getHeaders(),
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      }
    );

    const prompt = await this.prisma.prompt.create({
      data: {
        prompt_name: '',
        prompt_text: body.prompt_text,
        created_by: user_id
      }
    });

    await this.prisma.translationTextRequest.create({
      data: {
        user_id: user_id,
        source_lang_id: source_lang.language_id,
        target_lang_id: target_lang.language_id,
        req_id: aiRes.data.result.req_id,
        source_text: body.text,
        translated_text: aiRes.data.result.text[0].translated,
        ai_model_id: aiModel.id,
        prompt_id: prompt.prompt_id,
        dossier_id: body.dossier_id,
        status: body.status != null ? body.status : Status_text.COMPLETED,
        expiresAt: body.status != null ? new Date(Date.now() + 60 * 60 * 1000) : null,
      }
    });

    await this.prisma.fileTranslationRequest.updateMany({
      where: {
        created_by: user_id,
        deleted_at: null,
        expiresAt: { lt: new Date() }
      },
      data: {
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      }
    })

    return {
      result: aiRes.data.result,
      time_taken: aiRes.data.time_taken
    };
  }

  async getListAll() {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const language = await this.prisma.language.findMany();
    const dossier = await this.prisma.dossier.findMany({ where: { created_by: user_id } });
    const aiModel = await this.prisma.aIModel.findMany();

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
        source_lang: item.source_lang.language_code,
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

  async exportDocx(text: string, res: Response) {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: text || '',
                  size: 28,
                }),
              ],
            }),
          ],
        },
      ],
    });
    const buffer = await Packer.toBuffer(doc);
    const fileName = `translation_${Date.now()}.docx`;
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.send(buffer);
  }
}
