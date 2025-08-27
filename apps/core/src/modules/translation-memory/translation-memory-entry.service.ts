import { PrismaService } from "libs/modules/prisma/prisma.service";
import { CoreConfigService } from "../config/core-config.service";
import { FileTranslationService } from "../file-translation/file-translation.service";
import { CreateTranslationMemoryEntryDto } from "./dto/create-TM-entry.dto";
import { UpdateTranslationMemoryEntryDto } from "./dto/update-TM-entry.dto";
import { ApiException } from "libs/utils/exception";
import { ErrorCode, ItemMessage } from "libs/utils/enum";
import { HttpStatus, Inject } from "@nestjs/common";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Readable } from "stream";
import * as XLSX from "xlsx";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { assignPaging, returnPaging } from "libs/utils/helpers";
import { getAllTranslationMemoryDto } from "./dto/getAll-TM.dto";

export class TranslationMemoryEntryService {
    constructor(
        @Inject('S3_CLIENT') private readonly s3Client: S3Client,
        private readonly prismaService: PrismaService,
        private readonly coreConfigService: CoreConfigService,
        private readonly fileTranslationService: FileTranslationService,
    ) { }

    async getAll_TMEntryByTMId(translationMemoryId: number, query: getAllTranslationMemoryDto) {
        try {
            const pagingParams = assignPaging(query);
            const orderObject = {
                sortKey: pagingParams.sortKey || 'entry_id',
                sortOrder: pagingParams.sortOrder || 'asc',
            }
            const whereCondition: any = {
                tm_id: translationMemoryId,
                deleted_at: null,
            };
            if (pagingParams.search) {
                whereCondition.OR = [
                    { source_text: { startsWith: pagingParams.search, mode: 'insensitive' } },
                    { target_text: { startsWith: pagingParams.search, mode: 'insensitive' } },
                ];
            }
            const translations = await this.prismaService.translationMemoryEntry.findMany({
                where: whereCondition,
                skip: pagingParams.skip,
                take: pagingParams.pageSize,
                orderBy: { [orderObject.sortKey]: orderObject.sortOrder },
                select: {
                    entry_id: true,
                    tm_id: true,
                    source_text: true,
                    target_text: true,
                    usage_count: true,
                    project: {
                        select: {
                            project_id: true,
                            project_name: true,
                        }
                    },
                    updated_at: true
                }
            })

            const totalItems = await this.prismaService.translationMemoryEntry.count({
                where: whereCondition,
            });
            return returnPaging(translations, totalItems, pagingParams);
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.NOT_FOUND}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async create_TMEntry(translationMemoryId: number, dto: CreateTranslationMemoryEntryDto) {
        try {
            const newTMEntry = await this.prismaService.translationMemoryEntry.create({
                data: {
                    tm_id: translationMemoryId,
                    source_text: dto.original_text,
                    target_text: dto.translation_text,
                    project_id: dto.project_id ?? null,
                }
            })
            return newTMEntry;
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.FAIL_CREATE}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async getOne_TMEntry(translationId: number) {
        try {
            const TMEntry = await this.prismaService.translationMemoryEntry.findFirst({
                where: {
                    entry_id: translationId,
                    deleted_at: null
                }
            })
            return TMEntry;
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.NOT_FOUND}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async update_TMEntry(translationId: number, dto: UpdateTranslationMemoryEntryDto) {
        const existTMEntry = await this.getOne_TMEntry(translationId);

        try {
            const updatedTMEntry = await this.prismaService.translationMemoryEntry.update({
                where: {
                    entry_id: translationId
                },
                data: {
                    source_text: dto.original_text ?? existTMEntry?.source_text,
                    target_text: dto.translation_text ?? existTMEntry?.target_text,
                    project_id: dto.project_id ?? existTMEntry?.project_id
                }
            })
            return updatedTMEntry;
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.FAIL_UPDATE}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async delete_TMEntry(translationId: number) {
        const existTMEntry = await this.getOne_TMEntry(translationId);

        try {
            const deletedTMEntry = await this.prismaService.translationMemoryEntry.update({
                where: {
                    entry_id: translationId
                },
                data: {
                    deleted_at: new Date()
                }
            })
            return deletedTMEntry;
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.FAIL_DELETE}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async getPresignedUrl(body: { filename: string, ext: string }) {
        return this.fileTranslationService.getPresignedUrl(body);
    }

    async importFromS3(translationMemoryId: number, s3Key: string) {
        try {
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
            const translations: any = XLSX.utils.sheet_to_json(worksheet);

            const newTranslationMemoryEntries: any = [];

            for (const translation of translations) {
                const newUserGlossaryEntry = await this.prismaService.translationMemoryEntry.create({
                    data: {
                        tm_id: translationMemoryId,
                        source_text: translation.source_text,
                        target_text: translation.target_text,
                    }
                })
                newTranslationMemoryEntries.push(newUserGlossaryEntry);
            }

            return {
                message: `Successfully processed file from S3 key: ${s3Key}`,
                newTranslationMemoryEntries,
            };
        } catch (error) {
            throw new ApiException(
                error.message,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            );
        }
    }

    async exportToS3(translationMemoryId: number) {
        try {
            const translations = await this.prismaService.translationMemoryEntry.findMany({
                where: {
                    tm_id: translationMemoryId,
                    deleted_at: null
                },
                select: {
                    source_text: true,
                    target_text: true,
                    usage_count: true,
                    project: { select: { project_name: true } }
                }
            })
            const result = translations.map(translation => ({
                source_text: translation.source_text,
                target_text: translation.target_text,
                usage_count: translation.usage_count,
                project_use: translation.project?.project_name
            }));

            const worksheet = XLSX.utils.json_to_sheet(result);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Translation');
            const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

            const s3Key = `exports/translation-${Date.now()}.xlsx`;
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