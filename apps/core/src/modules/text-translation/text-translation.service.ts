import { BadRequestException, HttpStatus, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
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
import { Prisma } from '@prisma/client';

@Injectable()
export class TextTranslationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: CoreConfigService
  ) { }

  async translationText(body: TextTranslationDto) {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;

    const [dossier, aiModel, sourceLang, targetLang] = await Promise.all([
      this.prisma.dossier.findUnique({ where: { dossier_id: body.dossier_id } }),
      this.prisma.aIModel.findUnique({ where: { id: body.ai_module_id } }),
      this.prisma.language.findUnique({ where: { language_id: body.source_lang_id } }),
      this.prisma.language.findUnique({ where: { language_id: body.target_lang_id } }),
    ]);

    if (!dossier || !aiModel || !sourceLang || !targetLang) {
      throw new NotFoundException('dossier or aiModel or source_lang or target_lang not found');
    }
    if (!sourceLang.language_code || !targetLang.language_code) {
      throw new BadRequestException('source/target language_code is missing');
    }

    const formData = require('form-data');
    const form = new formData();
    form.append('plain_txt', body.text ?? '');
    form.append('file_lang', sourceLang.language_code);
    form.append('dest_lang', targetLang.language_code);
    if (body.prompt_text) form.append('custom_prompt', body.prompt_text);

    let aiRes: any;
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

    const result = aiRes?.data?.result;
    const time_taken = aiRes?.data?.time_taken;
    if (!result || !result.req_id || !Array.isArray(result.text) || !result.text[0]?.translated) {
      throw new ServiceUnavailableException('AI response malformed');
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        const prompt = await tx.prompt.create({
          data: {
            prompt_name: body.prompt_text ? body.prompt_text.slice(0, 64) : 'translation_prompt',
            prompt_text: body.prompt_text ?? '',
            created_by: user_id,
          },
        });

        await tx.translationTextRequest.create({
          data: {
            user_id,
            source_lang_id: sourceLang.language_id,
            target_lang_id: targetLang.language_id,
            req_id: result.req_id,
            source_text: body.text,
            translated_text: result.text[0].translated,
            project_id: body.project_id,
            ai_model_id: aiModel.id,
            prompt_id: prompt.prompt_id,
            dossier_id: body.dossier_id,
            status: Status_text.COMPLETED,
            expiresAt: null,
          },
        });

        return prompt;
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
