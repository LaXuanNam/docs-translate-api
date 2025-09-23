import { Injectable } from "@nestjs/common";
import { AnthropicProvider } from "./anthropic.provider";
import { GoogleProvider } from "./google.provider";
import { OpenAIProvider } from "./openai.provider";
import { AIModelProvider } from "libs/utils/enum";

@Injectable()
export class AiProviderFactory {
    constructor(
        private readonly openai: OpenAIProvider,
        private readonly anthropic: AnthropicProvider,
        private readonly google: GoogleProvider,
    ) { }
    get(provider: AIModelProvider) {
        switch (provider) {
            case AIModelProvider.OpenAI:
                return this.openai;
            case AIModelProvider.Anthropic:
                return this.anthropic;
            case AIModelProvider.Google:
                return this.google;
            default:
                throw new Error(`Unsupported provider: ${provider}`);
        }
    }
}
