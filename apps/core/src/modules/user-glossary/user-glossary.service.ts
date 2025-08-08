import { HttpStatus, Injectable } from "@nestjs/common";
import { PrismaService } from "libs/modules/prisma/prisma.service";
import { ErrorCode, ItemMessage } from "libs/utils/enum";
import { ApiException } from "libs/utils/exception";
import { CreateUserGlossaryDto } from "./dto/glossary/create-user-glossary.dto";
import { ContextProvider } from "libs/utils/providers/context.provider";
import { User } from "@prisma/client";
import { UpdateUserGlossaryDto } from "./dto/glossary/update-user-glossary.dto";
import { GetAllUserGlossaryDto } from "./dto/glossary/getAll-user-glossary.dto";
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
                whereCondition.glossary_name = {
                    startsWith: pagingParams.search,
                    mode: 'insensitive'
                }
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
        try {
            const newUserGlossary = await this.prismaService.userGlossary.create({
                data: {
                    created_by: user.user_id,
                    glossary_name: dto.glossary_name,
                    description: dto.description ?? null,
                    category: dto.category,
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
        const existUserGlossary = await this.getOne(glossaryId);
        try {
            const updatedUserGlossary = await this.prismaService.userGlossary.update({
                where: {
                    glossary_id: glossaryId
                },
                data: {
                    glossary_name: dto.glossary_name ?? existUserGlossary.glossary_name,
                    description: dto.description ?? existUserGlossary.description,
                    category: dto.category ?? existUserGlossary.category,
                }
            })
            return updatedUserGlossary;
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.FAIL_UPDATE}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }
    }

    async deleteItem(glossaryId: number) {
        const existUserGlossary = await this.getOne(glossaryId);

        try {
            const deletedUserGlossary = await this.prismaService.userGlossary.update({
                where: {
                    glossary_id: glossaryId
                },
                data: {
                    deleted_at: new Date()
                }
            });
            const deletedEntryOfGlossary = await this.prismaService.userGlossaryEntry.updateMany({
                where: {
                    glossary_id: glossaryId
                },
                data: {
                    deleted_at: new Date()
                }
            })
            return {
                ...deletedUserGlossary,
                deletedEntryOfGlossary
            };
        } catch (error) {
            throw new ApiException(
                `${ItemMessage.FAIL_DELETE}: ${error.message}`,
                HttpStatus.BAD_REQUEST,
                ErrorCode.INVALID_INPUT
            )
        }

    }
}