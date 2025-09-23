import { AiProviderTesterAndTranslator } from "./ai-provider.interface";
import { CreateAIModelDto } from "../dto/create-AI-model.dto";
import { Injectable } from "@nestjs/common";
import { AiTestResult, TranslateTextArgs, TranslateResult, TranslateFileArgs, Segment } from "libs/utils/type";

@Injectable()
export class OpenAIProvider implements AiProviderTesterAndTranslator {
    async testConnection(dto: CreateAIModelDto): Promise<AiTestResult> {
        const base = (dto.custom_endPoint?.trim() || 'https://api.openai.com/v1').replace(/\/$/, '');
        const urlResponses = `${base}/responses`;
        const urlChat = `${base}/chat/completions`;

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${dto.api_key}`,
        };

        const bodyResponses = JSON.stringify({
            model: dto.name_model,
            input: 'ping',
            max_output_tokens: Math.min(10, Math.max(1, dto.max_token)),
            temperature: dto.temperature,
            top_p: dto.top_p,
        });

        const bodyChat = JSON.stringify({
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
            let res = await fetch(urlResponses, {
                method: 'POST',
                headers,
                body: bodyResponses,
                signal: controller.signal,
            } as any);

            if (res.status === 404 || res.status === 400) {
                res = await fetch(urlChat, {
                    method: 'POST',
                    headers,
                    body: bodyChat,
                    signal: controller.signal,
                } as any);
            }
            const latency = Date.now() - t0;
            const text = await res.json();
            const isJson = (res.headers.get('content-type') || '').includes('application/json');
            const result = isJson ? text : text.text;
            let data: any = {};
            try { if (isJson) data = JSON.parse(result); } catch (e) { }

            if (!res.ok) {
                const code = data?.error?.code || data?.error?.type || 'request_failed';
                const message = data?.error?.message || text.slice(0, 400) || 'Unknown error';

                return {
                    ok: false,
                    provider: dto.provider,
                    name_model: dto.name_model,
                    custom_endPoint: base,
                    status: res.status,
                    latencyMs: latency,
                    error: { code, message },
                };
            }

            const sampleOutput =
                data?.output_text ??
                data?.choices?.[0]?.message?.content ??
                data?.choices?.text ??
                (isJson ? undefined : text.slice(0, 200));

            return {
                ok: true,
                provider: dto.provider,
                name_model: dto.name_model,
                custom_endPoint: base,
                status: res.status,
                latencyMs: latency,
                sampleOutput: String(sampleOutput || '').slice(0, 120),
            };
        } catch (err: any) {
            const latency = Date.now() - t0;
            return { ok: false, provider: dto.provider, name_model: dto.name_model, custom_endPoint: base, status: 0, latencyMs: latency, error: { code: err?.name || 'network_error', message: err?.message || 'Network/timeout error' } };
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
