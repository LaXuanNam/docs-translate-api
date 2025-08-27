import { CoreControllers } from "libs/utils/decorators/controller-customer.decorator";
import { TranslationMemoryService } from "./translation-memory.service";
import { Body, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { Auth } from "libs/utils";
import { CreateTranslationMemoryDto } from "./dto/create-TM.dto";
import { CreateTranslationMemoryEntryDto } from "./dto/create-TM-entry.dto";
import { UpdateTranslationMemoryDto } from "./dto/update-TM.dto";
import { UpdateTranslationMemoryEntryDto } from "./dto/update-TM-entry.dto";
import { getAllTranslationMemoryDto } from "./dto/getAll-TM.dto";
import { PermissionTypeOfSystem } from "libs/utils/enum";
import { TranslationMemoryEntryService } from "./translation-memory-entry.service";

@CoreControllers({
    path: 'translation-memory',
    version: '1',
    tag: 'Translation Memory'
})
export class TranslationMemoryController {
    constructor(
        private readonly translationMemoryService: TranslationMemoryService,
        private readonly translationMemoryEntryService: TranslationMemoryEntryService,
    ) { }

    @Auth([PermissionTypeOfSystem.READ_TRANSLATION_MEMORY])
    @Get()
    @HttpCode(HttpStatus.OK)
    async getAllTM(
        @Query() query: getAllTranslationMemoryDto
    ) {
        return await this.translationMemoryService.getAll(query);
    }

    @Auth([PermissionTypeOfSystem.READ_TRANSLATION_MEMORY])
    @Get(':translationMemoryId')
    @HttpCode(HttpStatus.OK)
    async getOneTM(
        @Param('translationMemoryId', ParseIntPipe) translationMemoryId: number,
    ) {
        return await this.translationMemoryService.getOne(translationMemoryId);
    }

    @Auth([PermissionTypeOfSystem.CREATE_TRANSLATION_MEMORY])
    @Post()
    @HttpCode(HttpStatus.OK)
    async createTM(
        @Body() dto: CreateTranslationMemoryDto
    ) {
        return await this.translationMemoryService.createTM(dto);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_TRANSLATION_MEMORY])
    // @Auth()
    @Patch(":translationMemoryId")
    @HttpCode(HttpStatus.OK)
    async updateTM(
        @Param('translationMemoryId', ParseIntPipe) translationMemoryId: number,
        @Body() dto: UpdateTranslationMemoryDto
    ) {
        return await this.translationMemoryService.updateTM(translationMemoryId, dto);
    }

    @Auth([PermissionTypeOfSystem.DELETE_TRANSLATION_MEMORY])
    @Delete(":translationMemoryId")
    @HttpCode(HttpStatus.OK)
    async deleteTM(
        @Param('translationMemoryId', ParseIntPipe) translationMemoryId: number,
    ) {
        return await this.translationMemoryService.deleteTM(translationMemoryId);
    }

    @Auth([PermissionTypeOfSystem.READ_TRANSLATION_MEMORY])
    @Get("translations/:translationMemoryId")
    @HttpCode(HttpStatus.OK)
    async getAll_TMEntryByTMId(
        @Param('translationMemoryId', ParseIntPipe) translationMemoryId: number,
        @Query() query: getAllTranslationMemoryDto
    ) {
        return await this.translationMemoryEntryService.getAll_TMEntryByTMId(translationMemoryId, query);
    }

    @Auth([PermissionTypeOfSystem.READ_TRANSLATION_MEMORY])
    @Get("translations/:translationId")
    @HttpCode(HttpStatus.OK)
    async getOne_TMEntry(
        @Param('translationId', ParseIntPipe) translationId: number
    ) {
        return await this.translationMemoryEntryService.getOne_TMEntry(translationId);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_TRANSLATION_MEMORY])
    @Post(":translationMemoryId/translations")
    @HttpCode(HttpStatus.OK)
    async create_TMEntry(
        @Param('translationMemoryId', ParseIntPipe) translationMemoryId: number,
        @Body() dto: CreateTranslationMemoryEntryDto
    ) {
        return await this.translationMemoryEntryService.create_TMEntry(translationMemoryId, dto);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_TRANSLATION_MEMORY])
    @Patch("translations/:translationId")
    @HttpCode(HttpStatus.OK)
    async update_TMEntry(
        @Param('translationId', ParseIntPipe) translationId: number,
        @Body() dto: UpdateTranslationMemoryEntryDto
    ) {
        return await this.translationMemoryEntryService.update_TMEntry(translationId, dto);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_TRANSLATION_MEMORY])
    @Delete("translations/:translationId")
    @HttpCode(HttpStatus.OK)
    async delete_TMEntry(
        @Param('translationId', ParseIntPipe) translationId: number
    ) {
        return await this.translationMemoryEntryService.delete_TMEntry(translationId);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_TRANSLATION_MEMORY])
    @Post('presigned-url')
    @HttpCode(HttpStatus.OK)
    async getPresignedUrl(
        @Body() body: { filename: string; ext: string }
    ) {
        return await this.translationMemoryEntryService.getPresignedUrl(body);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_TRANSLATION_MEMORY])
    @Post(':translationMemoryId/import-translation')
    @HttpCode(HttpStatus.OK)
    async importTranslation(
        @Param('translationMemoryId', ParseIntPipe) translationMemoryId: number,
        @Body('s3Key') s3Key: string,
    ) {
        return this.translationMemoryEntryService.importFromS3(translationMemoryId, s3Key);
    }

    @Auth([PermissionTypeOfSystem.READ_TRANSLATION_MEMORY])
    @Get(':translationMemoryId/export-translation')
    @HttpCode(HttpStatus.OK)
    async exportTranslation(
        @Param('translationMemoryId', ParseIntPipe) translationMemoryId: number,
    ) {
        return this.translationMemoryEntryService.exportToS3(translationMemoryId);
    }
}