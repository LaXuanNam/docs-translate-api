import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "libs/modules/prisma/prisma.service";
import { ErrorCode, ItemMessage } from "libs/utils/enum";
import { ApiException } from "libs/utils/exception";
import { CreateUserGlossaryEntryDto } from "./dto/glossary-entry/create-user-glossary-entry.dto";
import { ContextProvider } from "libs/utils/providers/context.provider";
import { User } from "@prisma/client";
import { UpdateUserGlossaryEntryDto } from "./dto/glossary-entry/update-user-glossary-entry.dto";
import { GetAllUserGlossaryEntryDto } from "./dto/glossary-entry/getAll-user-glossary-entry.dto";
import { assignPaging, returnPaging } from "libs/utils/helpers";
import { CoreConfigService } from "../config/core-config.service";
import { FileTranslationService } from "../file-translation/file-translation.service";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import * as XLSX from "xlsx";
import { Readable } from "stream";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

@Injectable()
export class UserGlossaryEntryService {
    constructor(
        @Inject('S3_CLIENT') private readonly s3Client: S3Client,
        private readonly prismaService: PrismaService,
        private readonly coreConfigService: CoreConfigService,
        private readonly fileTranslationService: FileTranslationService,
    ) {}

    private async findByEntryId(glossaryEntryId: number) {
        const glossaryEntry = await this.prismaService.userGlossaryEntry.findFirst({
            where: {
                entry_id: glossaryEntryId,
                deleted_at: null
            }
        });
        return glossaryEntry;
    }

    async getAll(glossaryId: number, params: GetAllUserGlossaryEntryDto) {
        const existGlossary = await this.prismaService.userGlossary.findFirst({
            where: {
                glossary_id: glossaryId,
                deleted_at: null
            }
        })
        if (!existGlossary) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }
        try {
            const pagingParams = assignPaging(params);
            const orderObject: any = {
                sortKey: pagingParams.sortKey || 'entry_id',
                sortOrder: pagingParams.sortOrder || 'asc',
            }

            const whereCondition: any = {
                glossary_id: glossaryId,
            };
            if (pagingParams.search) {
                whereCondition.OR = [
                    { original_term: { startsWith: pagingParams.search, mode: 'insensitive' } },
                    { translated_term: { startsWith: pagingParams.search, mode: 'insensitive' } },
                ];
            }
            whereCondition.deleted_at = pagingParams.isDeleted ? { not: null } : null;

            const data = await this.prismaService.userGlossaryEntry.findMany({
                where: whereCondition,
                skip: pagingParams.skip,
                take: pagingParams.pageSize,
                orderBy: { [orderObject.sortKey]: orderObject.sortOrder },
            });
            const totalItems = await this.prismaService.userGlossaryEntry.count({
                where: whereCondition,
            });
        
            return returnPaging(data, totalItems, pagingParams);
        } catch (error) {
            throw new ApiException(
                error.message,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async getOne(glossaryEntryId: number) {
        const glossaryEntry = await this.findByEntryId(glossaryEntryId);
        if (!glossaryEntry) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }
        return glossaryEntry;
    }

    async create(glossaryId: number, dto: CreateUserGlossaryEntryDto) {
        const user: User = ContextProvider.getAuthUser();
        if (!user) {
            throw new ApiException(
                ItemMessage.FORBIDDEN,
                HttpStatus.FORBIDDEN,
                ErrorCode.INVALID_INPUT
            )
        }

        const existUserGlossary = await this.prismaService.userGlossary.findFirst({
            where: {
                glossary_id: glossaryId,
                deleted_at: null
            }
        })
        if (!existUserGlossary) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }

        const existSourceLanguage = await this.prismaService.language.findFirst({
            where: {
                language_code: dto.source_lang,
            },
            select: {
                language_id: true
            }
        })
        if (!existSourceLanguage) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }

        const existTargetLanguage = await this.prismaService.language.findFirst({
            where: {
                language_code: dto.target_lang,
            },
            select: {
                language_id: true
            }
        })
        if (!existTargetLanguage) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }
        
        try {
            const newUserGlossaryEntry = await this.prismaService.userGlossaryEntry.create({
                data: {
                    created_by: user.user_id,
                    glossary_id: glossaryId,
                    original_term: dto.original_term,
                    translated_term: dto.translated_term,
                    description: dto.description,
                    source_lang_id: existSourceLanguage.language_id,
                    target_lang_id: existTargetLanguage.language_id,
                }
            })
            return newUserGlossaryEntry;
        } catch (error) {
            throw new ApiException(
                ItemMessage.FAIL_CREATE,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async update(glossaryEntryId: number, dto: UpdateUserGlossaryEntryDto) {
        const existUserGlossaryEntry = await this.findByEntryId(glossaryEntryId);
        if (!existUserGlossaryEntry) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }
        let sourceLangId = existUserGlossaryEntry.source_lang_id;
        if (dto.source_lang) {
            const existSourceLanguage = await this.prismaService.language.findFirst({
                where: {
                    language_code: dto.source_lang,
                },
                select: {
                    language_id: true
                }
            })
            if (!existSourceLanguage) {
                throw new ApiException(
                    ItemMessage.NOT_FOUND,
                    HttpStatus.NOT_FOUND,
                    ErrorCode.INVALID_INPUT
                )
            }
            sourceLangId = existSourceLanguage.language_id;
        }
        
        let targetLangId = existUserGlossaryEntry.target_lang_id;
        if (dto.target_lang) {
            const existTargetLanguage = await this.prismaService.language.findFirst({
                where: {
                    language_code: dto.target_lang,
                }
            })
            if (!existTargetLanguage) {
                throw new ApiException(
                    ItemMessage.NOT_FOUND,
                    HttpStatus.NOT_FOUND,
                    ErrorCode.INVALID_INPUT
                )
            }
            targetLangId = existTargetLanguage.language_id;
        }
        
        try {
            const updatedUserGlossaryEntry = await this.prismaService.userGlossaryEntry.update({
                where: {
                    entry_id: glossaryEntryId
                },
                data: {
                    original_term: dto.original_term ?? existUserGlossaryEntry.original_term,
                    translated_term: dto.translated_term ?? existUserGlossaryEntry.translated_term,
                    source_lang_id: sourceLangId,
                    target_lang_id: targetLangId,
                    description: dto.description ?? existUserGlossaryEntry.description,
                }
            })
            return updatedUserGlossaryEntry;
        } catch (error) {
            throw new ApiException(
                ItemMessage.FAIL_UPDATE,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async deleteItem(glossaryEntryId: number) {
        const existUserGlossaryEntry = await this.findByEntryId(glossaryEntryId);
        if (!existUserGlossaryEntry) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }

        try {
            const deletedUserGlossaryEntry = await this.prismaService.userGlossaryEntry.update({
                where: {
                    entry_id: glossaryEntryId,
                    deleted_at: null
                },
                data: {
                    deleted_at: new Date()
                }
            })
            return deletedUserGlossaryEntry;
        } catch (error) {
            throw new ApiException(
                ItemMessage.FAIL_DELETE,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async getPresignedUrl(body: { filename: string, ext: string }) {
        return this.fileTranslationService.getPresignedUrl(body);
    }

    async importFromS3(glossaryId: number, s3Key: string) {
        try {
            const user: User = ContextProvider.getAuthUser();
            const user_id = user.user_id;
            const command = new GetObjectCommand({
                Bucket: this.coreConfigService.aws.awsBucket,
                Key: s3Key,
            });
            const response = await this.s3Client.send(command);
        
            const stream = response.Body as Readable;
            if (!stream) {
                throw new ApiException(
                    'File not found, S3 response body is undefined or not a stream',
                    HttpStatus.NOT_FOUND,
                    ErrorCode.INVALID_INPUT
                );
            }
        
            const chunks = [];
            for await (let chunk of stream) {
                chunks.push(chunk);
            }
            const buffer = Buffer.concat(chunks);

            const workbook = XLSX.read(buffer, { type: 'buffer' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const terminologies: any = XLSX.utils.sheet_to_json(worksheet);

            const newUserGlossaryEntries: any = [];

            for (const terminology of terminologies) {
                const existSourceLanguage = await this.prismaService.language.findFirst({
                    where: {
                        language_code: terminology.source_lang,
                    },
                    select: {
                        language_id: true
                    }
                })
                if (!existSourceLanguage) {
                    throw new ApiException(
                        ItemMessage.NOT_FOUND,
                        HttpStatus.NOT_FOUND,
                        ErrorCode.INVALID_INPUT
                    )
                }

                const existTargetLanguage = await this.prismaService.language.findFirst({
                    where: {
                        language_code: terminology.target_lang,
                    },
                    select: {
                        language_id: true
                    }
                })
                if (!existTargetLanguage) {
                    throw new ApiException(
                        ItemMessage.NOT_FOUND,
                        HttpStatus.NOT_FOUND,
                        ErrorCode.INVALID_INPUT
                    )
                }

                const newUserGlossaryEntry = await this.prismaService.userGlossaryEntry.create({
                    data: {
                        created_by: user_id,
                        glossary_id: glossaryId,
                        original_term: terminology.original_term,
                        translated_term: terminology.translated_term,
                        source_lang_id: existSourceLanguage.language_id,
                        target_lang_id: existTargetLanguage.language_id,
                        description: terminology.description,
                    }
                })
                newUserGlossaryEntries.push(newUserGlossaryEntry);
            }

            return {
                message: `Successfully processed file from S3 key: ${s3Key}`,
                newUserGlossaryEntries,
            };
        } catch (error) {
            throw new ApiException(
                error.message,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            );
        }
    }

    async exportToS3(glossaryId: number) {
        try {
            const terminologies = await this.prismaService.userGlossaryEntry.findMany({
                where: {
                    glossary_id: glossaryId,
                    deleted_at: null
                },
                select: {
                    original_term: true,
                    translated_term: true,
                    description: true,
                    source_lang: { select: { language_code: true } },
                    target_lang: { select: { language_code: true } }
                }
            })
            const result = terminologies.map(terminology => ({
                original_term: terminology.original_term,
                translated_term: terminology.translated_term,
                description: terminology.description,
                source_language: terminology.source_lang.language_code,
                target_language: terminology.target_lang.language_code
            }));

            const worksheet = XLSX.utils.json_to_sheet(result);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Terminology');
            const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

            const s3Key = `exports/terminology-${Date.now()}.xlsx`;
            const command = new PutObjectCommand({
                Bucket: this.coreConfigService.aws.awsBucket,
                Key: s3Key,
                Body: buffer,
                ContentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            })
            await this.s3Client.send(command);

            const downloadCommand = new GetObjectCommand({
                Bucket: this.coreConfigService.aws.awsBucket,
                Key: s3Key
            });
            const signedUrl = await getSignedUrl(this.s3Client, downloadCommand, {
                expiresIn: 3600,
            });

            return {
                message: `Successfully uploaded file to S3 key: ${s3Key}`,
                signedUrl,
            };
        } catch (error) {
            throw new ApiException(
                error.message,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }
}