import { HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { ApiException } from 'libs/utils/exception';
import { ErrorCode, ItemMessage } from 'libs/utils/enum';

@Injectable()
export class SettingService {
  constructor(private readonly prismaService: PrismaService) {}

    async getSetting() {
        const setting = await this.prismaService.setting.findFirst({
            select: {
                id: true,
                auto_save: true,
                notifications: true,
                default_language_id: true,
                maximum_file_size: true,
                session_time_out: true,
                audit_log: true,
                two_FA: true,
                language: {
                    select: {
                        language_code: true,
                    },
                },
            },
        });
        if(!setting) {
            const vietnameseLanguage = await this.prismaService.language.findFirst({
                where: {
                    language_code: "vi"
                },
                select: { language_id: true}
            })
            if (!vietnameseLanguage) {
                throw new ApiException(
                    'Default language (VIETNAMESE) not found',
                    HttpStatus.NOT_FOUND,
                    ErrorCode.INVALID_INPUT,
                );
            }
            try {
                const newSetting = await this.prismaService.setting.create({
                    data: {
                        auto_save: true,
                        notifications: true,
                        default_language_id: vietnameseLanguage?.language_id,
                        maximum_file_size: 50,
                        session_time_out: 60,
                        audit_log: true,
                        two_FA: false
                    }
                })
                return {
                    ...newSetting,
                    language_name: "VIETNAMESE",
                };
            } catch (error) {
                throw new ApiException(
                    `${ItemMessage.FAIL_CREATE}: ${error.message}`,
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.INVALID_INPUT
                )
            }
        }
        return setting;
    }

    async updateSetting(dto: UpdateSettingDto) {
        const existSetting = await this.prismaService.setting.findFirst({});
        if (!existSetting) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
        let languageId: any = existSetting.default_language_id;
        if (dto.default_language) {
            const language = await this.prismaService.language.findFirst({
                where: {
                    language_code: dto.default_language
                },
                select: { language_id: true }
            })
            if (!language) {
                throw new ApiException(
                    `Language ${dto.default_language} not found`,
                    HttpStatus.NOT_FOUND,
                    ErrorCode.INVALID_INPUT,
                );
            }
            languageId = language.language_id;
        }
        try {
            const updatedSetting = await this.prismaService.setting.update({
                where: {
                    id: existSetting.id
                },
                data: {
                    auto_save: dto.auto_save ?? existSetting?.auto_save,
                    notifications: dto.notifications ?? existSetting?.notifications,
                    default_language_id: languageId ?? existSetting?.default_language_id,
                    maximum_file_size: dto.maximum_file_size ?? existSetting?.maximum_file_size,
                    session_time_out: dto.session_time_out ?? existSetting?.session_time_out,
                    audit_log: dto.audit_log ?? existSetting?.audit_log,
                }
            })
            return updatedSetting;
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.FAIL_UPDATE}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }
}
