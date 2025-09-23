import { Module } from "@nestjs/common";
import { AIModelController } from "./AI-model.controller";
import { AIModelService } from "./AI-model.service";
import { OpenAIProvider } from "./providers/openai.provider";
import { AnthropicProvider } from "./providers/anthropic.provider";
import { GoogleProvider } from "./providers/google.provider";
import { AiProviderFactory } from "./providers/provider-factory";

@Module({
    imports: [],
    exports: [AiProviderFactory],
    controllers: [AIModelController],
    providers: [
        AIModelService,
        AiProviderFactory,
        OpenAIProvider,
        AnthropicProvider,
        GoogleProvider
    ]
})
export class AIModelModule { }