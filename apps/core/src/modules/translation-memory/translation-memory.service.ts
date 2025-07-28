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
        if (pagingParams.search) {
            whereCondition.tm_name = {
                contains: pagingParams.search,
            }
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

                return {
                    ...tm,
                    entryCount,
                    totalUsageCount,
                    projects,
                    createdBy
                };
            })
        );
        return returnPaging(data, totalItems, pagingParams);
    }

    async getOne(translationMemoryId: number, query: getAllTranslationMemoryDto) {
        const pagingParams = assignPaging(query);
        const orderObject = {
            sortKey: pagingParams.sortKey || 'entry_id',
            sortOrder: pagingParams.sortOrder || 'asc',
        }
        const whereCondition: any = {
            deleted_at: null,
        };
        if (pagingParams.search) {
            whereCondition.OR = [
                { source_text: { startsWith: pagingParams.search, mode: 'insensitive' } },
                { target_text: { startsWith: pagingParams.search, mode: 'insensitive' } },
            ];
        }
        const translationMemory = await this.prismaService.translationMemory.findFirst({
            where: {
                tm_id: translationMemoryId,
                deleted_at: null,
            },
            include: {
                entries: {
                    where: whereCondition,
                    skip: pagingParams.skip,
                    take: pagingParams.pageSize,
                    orderBy: { [orderObject.sortKey]: orderObject.sortOrder },
                    include: {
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
        const totalItems = await this.prismaService.translationMemoryEntry.count({
            where: {
                tm_id: translationMemoryId,
                ...whereCondition
            },
        });

        const data = {
            ...translationMemory,
            entryCount,
            totalUsageCount,
            projects,
            createdBy
        };
        return returnPaging([data], totalItems, pagingParams)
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
            return newTranslationMemory;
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
}