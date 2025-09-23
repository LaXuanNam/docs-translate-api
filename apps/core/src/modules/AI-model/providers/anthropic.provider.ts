import { AiProviderTesterAndTranslator } from "./ai-provider.interface";
import { CreateAIModelDto } from "../dto/create-AI-model.dto";
import { Injectable } from "@nestjs/common";
import { AiTestResult, TranslateTextArgs, TranslateResult, TranslateFileArgs, Segment } from "libs/utils/type";

@Injectable()
export class AnthropicProvider implements AiProviderTesterAndTranslator {
    async testConnection(dto: CreateAIModelDto): Promise<AiTestResult> {
        const base = (dto.custom_endPoint?.trim() || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
        const url = `${base}/messages`;

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'x-api-key': dto.api_key,
            'anthropic-version': '2023-06-01',
        };

        const body = JSON.stringify({
            model: dto.name_model,
            messages: [{ role: 'user', content: 'ping' }],
            max_tokens: Math.min(10, Math.max(1, dto.max_token)),
            temperature: dto.temperature,
            top_p: dto.top_p,
        });

        const controller = new AbortController();
        const timeoutMs = 10_000;
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const t0 = Date.now();

        try {
            const res = await fetch(url, {
                method: 'POST',
                headers,
                body,
                signal: controller.signal
            } as any);
            const latency = Date.now() - t0;
            const text = await res.text();
            let data: any;
            try { data = JSON.parse(text); } catch { }

            if (!res.ok) {
                return {
                    ok: false,
                    provider: dto.provider,
                    name_model: dto.name_model,
                    custom_endPoint: url,
                    status: res.status,
                    latencyMs: latency,
                    error: { message: data?.error?.message || text.slice(0, 400) }
                }
            }

            const sampleOutput = data?.content?.[0]?.text ?? text.slice(0, 160);
            return {
                ok: true,
                provider: dto.provider,
                name_model: dto.name_model,
                custom_endPoint: url,
                status: res.status,
                latencyMs: latency,
                sampleOutput: String(sampleOutput || '').slice(0, 120)
            };
        } catch (err: any) {
            const latency = Date.now() - t0;
            return { ok: false, provider: dto.provider, name_model: dto.name_model, custom_endPoint: url, status: 0, latencyMs: latency, error: { code: err?.name || 'network_error', message: err?.message || 'Network/timeout error' } };
        } finally {
            clearTimeout(timer);
        }
    }

    async translateText(args: TranslateTextArgs): Promise<TranslateResult> {

        return {
            translated_text: ''
        }
    }

    translateFile(args: TranslateFileArgs): Promise<{ segments: Segment[]; raw: any }> {
        throw new Error('Method not implemented.');
    }
}
