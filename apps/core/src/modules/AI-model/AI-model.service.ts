import { HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { CreateAIModelDto } from './dto/create-AI-model.dto';
import { UpdateAIModelDto } from './dto/update-AI-model.dto';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { ApiException } from 'libs/utils/exception';
import { AIModelProvider, ErrorCode, ItemMessage } from 'libs/utils/enum';
import { User } from '@prisma/client';
import { AiProviderFactory } from './providers/provider-factory';

@Injectable()
export class AIModelService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly factory: AiProviderFactory
  ) { }

  async getAll() {
    return await this.prismaService.aIModel.findMany({
      where: {
        deleted_at: null,
      },
    });
  }

  async getOne(aIModelId: number) {
    const AIModel = await this.prismaService.aIModel.findFirst({
      where: {
        id: aIModelId,
        deleted_at: null,
      },
    });
    if (!AIModel) {
      throw new ApiException(
        ItemMessage.NOT_FOUND,
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }
    return AIModel;
  }

  async create(dto: CreateAIModelDto) {
    const user: User = ContextProvider.getAuthUser();
    if (!user) {
      throw new ApiException(
        ItemMessage.FORBIDDEN,
        HttpStatus.FORBIDDEN,
        ErrorCode.INVALID_INPUT,
      );
    }
    try {
      const newAIModel = await this.prismaService.aIModel.create({
        data: {
          name_model: dto.name_model,
          provider: dto.provider,
          api_key: dto.api_key,
          custom_endPoint: dto.custom_endPoint ?? null,
          max_token: dto.max_token,
          temperature: dto.temperature,
          top_p: dto.top_p,
          create_by: user.user_id,
        },
      });
      return newAIModel;
    } catch (error) {
      throw new ApiException(
        ItemMessage.FAIL_CREATE,
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT,
      );
    }
  }

  async update(aIModelId: number, dto: UpdateAIModelDto) {
    const existAIModel = await this.getOne(aIModelId);
    try {
      const updatedAIModel = this.prismaService.aIModel.update({
        where: {
          id: aIModelId,
          deleted_at: null,
        },
        data: {
          name_model: dto.name_model ?? existAIModel.name_model,
          provider: dto.provider ?? existAIModel.provider,
          api_key: dto.api_key ?? existAIModel.api_key,
          custom_endPoint: dto.custom_endPoint ?? existAIModel.custom_endPoint,
          max_token: dto.max_token ?? existAIModel.max_token,
          temperature: dto.temperature ?? existAIModel.temperature,
          top_p: dto.top_p ?? existAIModel.top_p,
        },
      });
      return updatedAIModel;
    } catch (error) {
      throw new ApiException(
        ItemMessage.FAIL_UPDATE,
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT,
      );
    }
  }

  async deleteItem(aIModelId: number) {
    const existAIModel = await this.getOne(aIModelId);
    try {
      const deletedAIModel = this.prismaService.aIModel.update({
        where: {
          id: aIModelId,
          deleted_at: null,
        },
        data: {
          deleted_at: new Date(),
        },
      });
      return deletedAIModel;
    } catch (error) {
      throw new ApiException(
        ItemMessage.FAIL_DELETE,
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT,
      );
    }
  }

  async testConnection(aIModelId: number) {
    const AIModel = await this.prismaService.aIModel.findFirst({
      where: {
        id: aIModelId,
        deleted_at: null,
      },
    });
    if (!AIModel) {
      throw new ApiException(
        ItemMessage.NOT_FOUND,
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }

    const tester = this.factory.get(AIModel.provider as AIModelProvider);
    const testConnection = await tester.testConnection({
      name_model: AIModel.name_model,
      provider: AIModel.provider as AIModelProvider,
      api_key: AIModel.api_key,
      custom_endPoint: AIModel.custom_endPoint as string,
      max_token: AIModel.max_token,
      temperature: AIModel.temperature,
      top_p: AIModel.top_p,
    });

    if (testConnection.ok) {
      await this.prismaService.aIModel.update({
        where: {
          id: aIModelId,
          deleted_at: null,
        },
        data: {
          last_connect: new Date(),
        },
      })
    } else {
      await this.prismaService.aIModel.update({
        where: {
          id: aIModelId,
          deleted_at: null,
        },
        data: {
          last_connect: null,
        },
      })
    }

    return testConnection;
  }
}
