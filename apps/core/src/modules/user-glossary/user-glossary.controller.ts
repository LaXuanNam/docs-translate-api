import { CoreControllers } from "libs/utils/decorators/controller-customer.decorator";
import { UserGlossaryService } from "./user-glossary.service";
import { UserGlossaryEntryService } from "./user-glossary-entry.service";
import { Auth } from "libs/utils";
import { Body, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { CreateUserGlossaryDto } from "./dto/glossary/create-user-glossary.dto";
import { UpdateUserGlossaryDto } from "./dto/glossary/update-user-glossary.dto";
import { GetAllUserGlossaryDto } from "./dto/glossary/getAll-user-glossary.dto";
import { GetAllUserGlossaryEntryDto } from "./dto/glossary-entry/getAll-user-glossary-entry.dto";
import { UpdateUserGlossaryEntryDto } from "./dto/glossary-entry/update-user-glossary-entry.dto";
import { CreateUserGlossaryEntryDto } from "./dto/glossary-entry/create-user-glossary-entry.dto";
import { PermissionTypeOfSystem } from "libs/utils/enum";

@CoreControllers({
  path: 'user-glossary',
  version: '1',
  tag: 'User Glossary'
})
export class UserGlossaryController {
    constructor(
        private readonly userGlossaryService: UserGlossaryService,
        private readonly userGlossaryEntryService: UserGlossaryEntryService,
    ) {}

    // Endpoint of UserGlossary
    @Auth([PermissionTypeOfSystem.READ_GLOSSARY])
    @Get()
    @HttpCode(HttpStatus.OK)
    async getAllGlossary(
        @Query() params: GetAllUserGlossaryDto,
    ) {
        return this.userGlossaryService.getAll(params);
    }

    @Auth([PermissionTypeOfSystem.READ_GLOSSARY])
    @Get(":glossaryId")
    @HttpCode(HttpStatus.OK)
    async getOneGlossary(@Param('glossaryId', ParseIntPipe) glossaryId: number) {
        return this.userGlossaryService.getOne(glossaryId);
    }

    @Auth([PermissionTypeOfSystem.CREATE_GLOSSARY])
    @Post()
    @HttpCode(HttpStatus.OK)
    async createGlossary(@Body() dto: CreateUserGlossaryDto) {
        return this.userGlossaryService.create(dto);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_GLOSSARY])
    @Patch(":glossaryId")
    @HttpCode(HttpStatus.OK)
    async updateGlossary(
        @Param('glossaryId', ParseIntPipe) glossaryId: number,
        @Body() dto: UpdateUserGlossaryDto
    ) {
        return this.userGlossaryService.update(glossaryId, dto);
    }

    @Auth([PermissionTypeOfSystem.DELETE_GLOSSARY])
    @Delete(":glossaryId")
    @HttpCode(HttpStatus.OK)
    async deleteGlossary(@Param('glossaryId', ParseIntPipe) glossaryId: number) {
        return this.userGlossaryService.deleteItem(glossaryId);
    }

    // Endpoint of UserGlossaryEntry
    @Auth([PermissionTypeOfSystem.READ_GLOSSARY])
    @Get(':glossaryId/entries')
    @HttpCode(HttpStatus.OK)
    async getAllGlossaryEntry(
        @Param('glossaryId', ParseIntPipe) glossaryId: number,
        @Query() params: GetAllUserGlossaryEntryDto,
    ) {
        return this.userGlossaryEntryService.getAll(glossaryId, params);
    }

    @Auth([PermissionTypeOfSystem.READ_GLOSSARY])
    @Get(':glossaryId/entries/:entryId')
    @HttpCode(HttpStatus.OK)
    async getOneGlossaryEntry(@Param('entryId', ParseIntPipe) entryId: number) {
        return this.userGlossaryEntryService.getOne(entryId);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_GLOSSARY])
    @Post(':glossaryId/entries')
    @HttpCode(HttpStatus.OK)
    async createGlossaryEntry(
        @Param('glossaryId', ParseIntPipe) glossaryId: number,
        @Body() dto: CreateUserGlossaryEntryDto,
    ) {
        return this.userGlossaryEntryService.create(glossaryId, dto);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_GLOSSARY])
    @Patch(':glossaryId/entries/:entryId')
    @HttpCode(HttpStatus.OK)
    async updateGlossaryEntry(
        @Param('entryId', ParseIntPipe) entryId: number,
        @Body() dto: UpdateUserGlossaryEntryDto
    ) {
        return this.userGlossaryEntryService.update(entryId, dto);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_GLOSSARY])
    @Delete(':glossaryId/entries/:entryId')
    @HttpCode(HttpStatus.OK)
    async deleteGlossaryEntry(@Param('entryId', ParseIntPipe) entryId: number) {
        return this.userGlossaryEntryService.deleteItem(entryId);
    }

    // API for import export terminology
    @Auth([PermissionTypeOfSystem.UPDATE_GLOSSARY])
    @Post('presigned-url')
    @HttpCode(HttpStatus.OK)
    async getPresignedUrl(@Body() body: { filename: string; ext: string }) {
        return this.userGlossaryEntryService.getPresignedUrl(body);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_GLOSSARY])
    @Post(':glossaryId/import-terminology')
    @HttpCode(HttpStatus.OK)
    async importTerminology(
        @Param('glossaryId', ParseIntPipe) glossaryId: number,
        @Body('s3Key') s3Key: string,
    ) {
        return this.userGlossaryEntryService.importFromS3(glossaryId, s3Key);
    }

    @Auth([PermissionTypeOfSystem.READ_GLOSSARY])
    @Get(':glossaryId/export-terminology')
    @HttpCode(HttpStatus.OK)
    async exportTerminology(
        @Param('glossaryId', ParseIntPipe) glossaryId: number,
    ) {
        return this.userGlossaryEntryService.exportToS3(glossaryId);
    }
}