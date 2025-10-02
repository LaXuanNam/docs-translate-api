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
      include: {
        spec: true,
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
      const AiModelSpec = await this.prismaService.aIModelSpec.findFirst({
        where: {
          provider: dto.provider,
          name_model: dto.name_model,
          deleted_at: null,
        }
      });
      if (!AiModelSpec) {
        throw new ApiException(
          ItemMessage.NOT_FOUND,
          HttpStatus.NOT_FOUND,
          ErrorCode.INVALID_INPUT,
        );
      }
      const newAIModel = await this.prismaService.aIModel.create({
        data: {
          spec_id: AiModelSpec.id,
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
      const AiModelSpec = await this.prismaService.aIModelSpec.findFirst({
        where: {
          provider: dto.provider,
          name_model: dto.name_model,
          deleted_at: null,
        }
      });
      if (!AiModelSpec) {
        throw new ApiException(
          ItemMessage.NOT_FOUND,
          HttpStatus.NOT_FOUND,
          ErrorCode.INVALID_INPUT,
        );
      }
      const updatedAIModel = this.prismaService.aIModel.update({
        where: {
          id: aIModelId,
          deleted_at: null,
        },
        data: {
          spec_id: AiModelSpec.id,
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
    const AiModelSpec = await this.prismaService.aIModelSpec.findFirst({
      where: {
        id: AIModel.spec_id,
        deleted_at: null,
      }
    });
    if (!AiModelSpec) {
      throw new ApiException(
        ItemMessage.NOT_FOUND,
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }

    const tester = this.factory.get(AiModelSpec.provider as AIModelProvider);
    const testConnection = await tester.testConnection({
      name_model: AiModelSpec.name_model,
      provider: AiModelSpec.provider as AIModelProvider,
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
          is_active: true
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
          is_active: false
        },
      })
    }

    return testConnection;
  }

  async getProviderAndName() {
    const AiModelSpec = await this.prismaService.aIModelSpec.findMany({
      where: {
        deleted_at: null,
      }
    });
    if (!AiModelSpec) {
      throw new ApiException(
        ItemMessage.NOT_FOUND,
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }

    const grouped = AiModelSpec.reduce((acc, cur) => {
      const p = cur.provider as AIModelProvider;
      (acc[p] ||= []).push({ id: cur.id, name_model: cur.name_model });
      return acc;
    }, {} as Record<AIModelProvider, Array<{ id: number; name_model: string }>>);

    const order: AIModelProvider[] = [
      AIModelProvider.OpenAI,
      AIModelProvider.Google,
      AIModelProvider.Anthropic,
      AIModelProvider.Groq,
      AIModelProvider.xAI,
    ];

    const data: Record<string, Array<{ id: number; name_model: string }>> = {};
    for (const p of order) {
      if (grouped[p]?.length) data[p] = grouped[p];
    }

    return data;
  }
}
