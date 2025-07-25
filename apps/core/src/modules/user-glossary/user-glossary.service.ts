import { HttpStatus, Injectable } from "@nestjs/common";
import { PrismaService } from "libs/modules/prisma/prisma.service";
import { ErrorCode, ItemMessage } from "libs/utils/enum";
import { ApiException } from "libs/utils/exception";
import { CreateUserGlossaryDto } from "./dto/create-user-glossary.dto";
import { ContextProvider } from "libs/utils/providers/context.provider";
import { User } from "@prisma/client";
import { UpdateUserGlossaryDto } from "./dto/update-user-glossary.dto";
import { GetAllUserGlossaryDto } from "./dto/getAll-user-glossary.dto";
import { assignPaging, returnPaging } from "libs/utils/helpers";

@Injectable()
export class UserGlossaryService {
    constructor(private readonly prismaService: PrismaService) { }

    private async findByGlossaryId(glossaryId: number) {
        const glossary = await this.prismaService.userGlossary.findFirst({
            where: {
                glossary_id: glossaryId,
                deleted_at: null
            }
        });
        return glossary;
    }

    async getAll(params: GetAllUserGlossaryDto) {
        try {
            const pagingParams = assignPaging(params);
            const orderObject: any = {
                sortKey: pagingParams.sortKey || 'glossary_id',
                sortOrder: pagingParams.sortOrder || 'asc',
            }

            const whereCondition: any = {};
            if (pagingParams.category) {
                whereCondition.category = pagingParams.category;
            }
            if (pagingParams.search) {
                whereCondition.OR = [
                    { original_term: { startsWith: pagingParams.search, mode: 'insensitive' } },
                    { translated_term: { startsWith: pagingParams.search, mode: 'insensitive' } },
                ];
            }
            whereCondition.deleted_at = pagingParams.isDeleted ? { not: null } : null;

            const data = await this.prismaService.userGlossary.findMany({
                where: whereCondition,
                skip: pagingParams.skip,
                take: pagingParams.pageSize,
                orderBy: { [orderObject.sortKey]: orderObject.sortOrder },
            });
            const totalItems = await this.prismaService.userGlossary.count({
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

    async getOne(glossaryId: number) {
        const glossary = await this.findByGlossaryId(glossaryId);
        if (!glossary) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }
        return glossary;
    }

    async create(dto: CreateUserGlossaryDto) {
        const user: User = ContextProvider.getAuthUser();
        if (!user) {
            throw new ApiException(
                ItemMessage.FORBIDDEN,
                HttpStatus.FORBIDDEN,
                ErrorCode.INVALID_INPUT
            )
        }
        const existSourceLanguage = await this.prismaService.language.findFirst({
            where: {
                language_id: dto.source_lang_id,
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
                language_id: dto.target_lang_id,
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
            const newUserGlossary = await this.prismaService.userGlossary.create({
                data: {
                    created_by: user.user_id,
                    original_term: dto.original_term,
                    translated_term: dto.translated_term,
                    source_lang_id: dto.source_lang_id,
                    target_lang_id: dto.target_lang_id,
                    category: dto.category,
                    description: dto.description ?? null
                }
            })
            return newUserGlossary;
        } catch (error) {
            throw new ApiException(
                ItemMessage.FAIL_CREATE,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async update(glossaryId: number, dto: UpdateUserGlossaryDto) {
        const existUserGlossary = await this.findByGlossaryId(glossaryId);
        if (!existUserGlossary) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }
        const existSourceLanguage = await this.prismaService.language.findFirst({
            where: {
                language_id: dto.source_lang_id,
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
                language_id: dto.target_lang_id,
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
            const updatedUserGlossary = true// = await this.prismaService.userGlossary.update({
            //     where: {
            //         glossary_id: glossaryId
            //     },
            //     data: {
            //         original_term: dto.original_term ?? existUserGlossary.original_term,
            //         translated_term: dto.translated_term ?? existUserGlossary.translated_term,
            //         source_lang_id: dto.source_lang_id ?? existUserGlossary.source_lang_id,
            //         target_lang_id: dto.target_lang_id ?? existUserGlossary.target_lang_id,
            //         category: dto.category ?? existUserGlossary.category,
            //         description: dto.description ?? existUserGlossary.translated_term
            //     }
            // })
            return updatedUserGlossary;
        } catch (error) {
            throw new ApiException(
                ItemMessage.FAIL_UPDATE,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async deleteItem(glossaryId: number) {
        const existUserGlossary = await this.findByGlossaryId(glossaryId);
        if (!existUserGlossary) {
            throw new ApiException(
                ItemMessage.NOT_FOUND,
                HttpStatus.NOT_FOUND,
                ErrorCode.INVALID_INPUT
            )
        }

        try {
            const deletedUserGlossary = await this.prismaService.userGlossary.update({
                where: {
                    glossary_id: glossaryId,
                    deleted_at: null
                },
                data: {
                    deleted_at: new Date()
                }
            })
            return deletedUserGlossary;
        } catch (error) {
            throw new ApiException(
                ItemMessage.FAIL_DELETE,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }

    }
}