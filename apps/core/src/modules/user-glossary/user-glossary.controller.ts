import { CoreControllers } from "libs/utils/decorators/controller-customer.decorator";
import { UserGlossaryService } from "./user-glossary.service";
import { Auth } from "libs/utils";
import { Body, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { CreateUserGlossaryDto } from "./dto/create-user-glossary.dto";
import { UpdateUserGlossaryDto } from "./dto/update-user-glossary.dto";
import { GetAllUserGlossaryDto } from "./dto/getAll-user-glossary.dto";

@CoreControllers({
  path: 'glossary',
  version: '1',
  tag: 'Glossary'
})
export class UserGlossaryController {
    constructor(private readonly userGlossaryService: UserGlossaryService) {}

    @Auth()
    @Get()
    @HttpCode(HttpStatus.OK)
    async getAll(
        @Query() params: GetAllUserGlossaryDto,
    ) {
        return this.userGlossaryService.getAll(params);
    }

    @Auth()
    @Get(":glossaryId")
    @HttpCode(HttpStatus.OK)
    async getOne(@Param('glossaryId', ParseIntPipe) glossaryId: number) {
        return this.userGlossaryService.getOne(glossaryId);
    }

    @Auth()
    @Post()
    @HttpCode(HttpStatus.OK)
    async create(@Body() dto: CreateUserGlossaryDto) {
        return this.userGlossaryService.create(dto);
    }

    @Auth()
    @Patch(":glossaryId")
    @HttpCode(HttpStatus.OK)
    async update(
        @Param('glossaryId', ParseIntPipe) glossaryId: number,
        @Body() dto: UpdateUserGlossaryDto
    ) {
        return this.userGlossaryService.update(glossaryId, dto);
    }

    @Auth()
    @Delete(":glossaryId")
    @HttpCode(HttpStatus.OK)
    async deleteItem(@Param('glossaryId', ParseIntPipe) glossaryId: number) {
        return this.userGlossaryService.deleteItem(glossaryId);
    }
}