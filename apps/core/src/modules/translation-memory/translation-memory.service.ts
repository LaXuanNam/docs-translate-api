import { HttpStatus, Injectable } from "@nestjs/common";
import { PrismaService } from "libs/modules/prisma/prisma.service";
import { CreateTranslationMemoryDto } from "./dto/create-TM.dto";
import { CreateTranslationMemoryEntryDto } from "./dto/create-TM-entry.dto";
import { User } from "@prisma/client";
import { ContextProvider } from "libs/utils/providers/context.provider";
import { ApiException } from "libs/utils/exception";
import { ErrorCode, ItemMessage } from "libs/utils/enum";
import { UpdateTranslationMemoryDto } from "./dto/update-TM.dto";
import { UpdateTranslationMemoryEntryDto } from "./dto/update-TM-entry.dto";
import { getAllTranslationMemoryDto } from "./dto/getAll-TM.dto";
import { assignPaging, returnPaging } from "libs/utils/helpers";

@Injectable()
export class TranslationMemoryService {
    constructor(private readonly prismaService: PrismaService) { }

    async getAll(query: getAllTranslationMemoryDto) {
        const pagingParams = assignPaging(query);
        const orderObject = {
            sortKey: pagingParams.sortKey || 'tm_id',
            sortOrder: pagingParams.sortOrder || 'asc',
        }
        const whereCondition: any = {
            deleted_at: null,
        };
        if (pagingParams.search?.trim()) {
            const q = pagingParams.search.trim();
            whereCondition.OR = [
                { tm_name: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
            ];
        }
        const translationMemories = await this.prismaService.translationMemory.findMany({
            where: whereCondition,
            skip: pagingParams.skip,
            take: pagingParams.pageSize,
            orderBy: { [orderObject.sortKey]: orderObject.sortOrder },
            select: {
                tm_id: true,
                tm_name: true,
                description: true,
                created_by: true,
                updated_at: true,
                source_lang: {
                    select: {
                        language_code: true
                    }
                },
                target_lang: {
                    select: {
                        language_code: true
                    }
                },
                entries: {
                    where: {
                        deleted_at: null,
                    },
                    select: {
                        entry_id: true,
                        usage_count: true,
                        project: {
                            where: {
                                deleted_at: null,
                            },
                            select: {
                                project_id: true,
                                project_name: true,
                            },
                        },
                    },
                },
            },
        });
        const totalItems = await this.prismaService.translationMemory.count({
            where: whereCondition,
        });

        const data = await Promise.all(
            translationMemories.map(async (tm) => {
                const entryCount = tm.entries?.length ?? 0;
                const totalUsageCount = tm.entries?.length
                    ? tm.entries.reduce((sum, entry) => sum + entry.usage_count, 0)
                    : 0;

                const projects = Array.from(
                    new Map(
                        tm.entries
                            .filter((entry) => entry.project !== null)
                            .map((entry) => [entry.project?.project_id, entry.project])
                    ).values()
                );
                const createdBy = await this.prismaService.user.findFirst({
                    where: {
                        user_id: tm.created_by,
                        deleted_at: null
                    },
                    select: {
                        user_id: true,
                        name: true,
                    }
                })
                const { entries, ...rest } = tm;

                return {
                    ...rest,
                    entryCount,
                    totalUsageCount,
                    projects,
                    createdBy
                };
            })
        );
        return returnPaging(data, totalItems, pagingParams);
    }

    async getOne(translationMemoryId: number) {
        const translationMemory = await this.prismaService.translationMemory.findFirst({
            where: {
                tm_id: translationMemoryId,
                deleted_at: null,
            },
            select: {
                tm_id: true,
                tm_name: true,
                description: true,
                created_by: true,
                updated_at: true,
                source_lang: {
                    select: {
                        language_code: true
                    }
                },
                target_lang: {
                    select: {
                        language_code: true
                    }
                },
                entries: {
                    where: {
                        deleted_at: null,
                    },
                    select: {
                        entry_id: true,
                        usage_count: true,
                        project: {
                            where: {
                                deleted_at: null,
                            },
                            select: {
                                project_id: true,
                                project_name: true,
                            },
                        },
                    },
                },
            },
        });
        if (!translationMemory) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            );
        }

        const allEntries = await this.prismaService.translationMemoryEntry.findMany({
            where: {
                tm_id: translationMemoryId,
                deleted_at: null
            },
        });
        const entryCount = allEntries.length;
        const totalUsageCount = allEntries.length
            ? allEntries.reduce((sum, entry) => sum + entry.usage_count, 0)
            : 0;

        const projects = Array.from(
            new Map(
                translationMemory.entries
                    .filter((entry) => entry.project !== null)
                    .map((entry) => [entry.project?.project_id, entry.project])
            ).values()
        );
        const createdBy = await this.prismaService.user.findFirst({
            where: {
                user_id: translationMemory.created_by,
                deleted_at: null
            },
            select: {
                user_id: true,
                name: true,
            }
        })

        const { entries, ...rest } = translationMemory;

        const data = {
            ...rest,
            entryCount,
            totalUsageCount,
            projects,
            createdBy
        };
        return data;
    }

    async createTM(dto: CreateTranslationMemoryDto) {
        const user: User = ContextProvider.getAuthUser();
        if (!user) {
            throw new ApiException(
                "Forbidden resources",
                HttpStatus.FORBIDDEN,
                ErrorCode.INVALID_INPUT
            )
        }
        const sourceLang = await this.prismaService.language.findFirst({
            where: {
                language_code: dto.source_lang,
            },
            select: { language_id: true }
        })
        if (!sourceLang) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
        const targetLang = await this.prismaService.language.findFirst({
            where: {
                language_code: dto.target_lang,
            },
            select: { language_id: true }
        })
        if (!targetLang) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
        try {
            const newTranslationMemory = await this.prismaService.translationMemory.create({
                data: {
                    created_by: user.user_id,
                    tm_name: dto.tm_name,
                    source_lang_id: sourceLang.language_id,
                    target_lang_id: targetLang.language_id,
                }
            })
            return {
                ...newTranslationMemory,
                source_lang: {
                    language_code: dto.source_lang
                },
                target_lang: {
                    language_code: dto.target_lang
                }
            };
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.FAIL_CREATE}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async updateTM(translationMemoryId: number, dto: UpdateTranslationMemoryDto) {
        const existTM = await this.prismaService.translationMemory.findFirst({
            where: {
                tm_id: translationMemoryId,
                deleted_at: null
            }
        })
        if (!existTM) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }

        let sourceLangId = existTM.source_lang_id;
        if (dto.source_lang) {
            const sourceLang = await this.prismaService.language.findFirst({
                where: {
                    language_code: dto.source_lang,
                },
                select: { language_id: true },
            });
            if (!sourceLang) {
                throw new ApiException(
                    'Source language not found',
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.INVALID_INPUT,
                );
            }
            sourceLangId = sourceLang.language_id;
        }

        let targetLangId = existTM.target_lang_id;
        if (dto.target_lang) {
            const targetLang = await this.prismaService.language.findFirst({
                where: {
                    language_code: dto.target_lang,
                },
                select: { language_id: true },
            });
            if (!targetLang) {
                throw new ApiException(
                    'Target language not found',
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.INVALID_INPUT,
                );
            }
            targetLangId = targetLang.language_id;
        }
        try {
            const updatedTM = await this.prismaService.translationMemory.update({
                where: {
                    tm_id: translationMemoryId,
                },
                data: {
                    tm_name: dto.tm_name ?? existTM.tm_name,
                    description: dto.description ?? existTM.description,
                    source_lang_id: sourceLangId,
                    target_lang_id: targetLangId,
                }
            })
            return updatedTM;
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.FAIL_UPDATE}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async deleteTM(translationMemoryId: number) {
        const existTM = await this.prismaService.translationMemory.findFirst({
            where: {
                tm_id: translationMemoryId,
                deleted_at: null
            }
        })
        if (!existTM) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }
        try {
            const deletedTM = await this.prismaService.translationMemory.update({
                where: {
                    tm_id: translationMemoryId,
                    deleted_at: null
                },
                data: {
                    deleted_at: new Date()
                }
            })
            const deleted_TMEntry = await this.prismaService.translationMemoryEntry.updateMany({
                where: {
                    tm_id: translationMemoryId,
                    deleted_at: null
                },
                data: {
                    deleted_at: new Date()
                }
            })
            return deletedTM;
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.FAIL_DELETE}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }
}