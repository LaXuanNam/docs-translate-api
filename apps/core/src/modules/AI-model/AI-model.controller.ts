import { Body, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { Auth } from "libs/utils";
import { CoreControllers } from "libs/utils/decorators/controller-customer.decorator";
import { AIModelService } from "./AI-model.service";
import { CreateAIModelDto } from "./dto/create-AI-model.dto";
import { UpdateAIModelDto } from "./dto/update-AI-model.dto";
import { PermissionTypeOfSystem } from "libs/utils/enum";

@CoreControllers({
    path: "ai-model",
    version: "1",
    tag: "AI Model"
})
export class AIModelController {
    constructor(private readonly aIModelService: AIModelService) { }

    @Auth([PermissionTypeOfSystem.READ_AI_MODELS])
    @Get()
    @HttpCode(HttpStatus.OK)
    async getAll() {
        return this.aIModelService.getAll();
    }

    @Auth([PermissionTypeOfSystem.READ_AI_MODELS])
    @Get('get-provider-and-name')
    @HttpCode(HttpStatus.OK)
    getProviderAndName() {
        return this.aIModelService.getProviderAndName();
    }

    @Auth([PermissionTypeOfSystem.READ_AI_MODELS])
    @Get(':aIModelId')
    @HttpCode(HttpStatus.OK)
    async getOne(
        @Param('aIModelId', ParseIntPipe) aIModelId: number
    ) {
        return this.aIModelService.getOne(aIModelId);
    }

    @Auth([PermissionTypeOfSystem.CREATE_AI_MODELS])
    @Post()
    @HttpCode(HttpStatus.OK)
    async create(
        @Body() dto: CreateAIModelDto
    ) {
        return this.aIModelService.create(dto);
    }

    @Auth([PermissionTypeOfSystem.UPDATE_AI_MODELS])
    @Patch(':aIModelId')
    @HttpCode(HttpStatus.OK)
    async update(
        @Param('aIModelId', ParseIntPipe) aIModelId: number,
        @Body() dto: UpdateAIModelDto
    ) {
        return this.aIModelService.update(aIModelId, dto);
    }

    @Auth([PermissionTypeOfSystem.DELETE_AI_MODELS])
    @Delete(':aIModelId')
    @HttpCode(HttpStatus.OK)
    async deleteItem(
        @Param('aIModelId', ParseIntPipe) aIModelId: number,
    ) {
        return this.aIModelService.deleteItem(aIModelId);
    }

    @Auth([PermissionTypeOfSystem.CREATE_AI_MODELS])
    @Post('test-connection/:aIModelId')
    @HttpCode(HttpStatus.OK)
    testConnection(@Param('aIModelId', ParseIntPipe) aIModelId: number) {
        return this.aIModelService.testConnection(aIModelId);
    }
}