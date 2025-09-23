import { Injectable } from '@nestjs/common';
import { AiProviderTesterAndTranslator } from './ai-provider.interface';
import { CreateAIModelDto } from '../dto/create-AI-model.dto';
import { AiTestResult, TranslateTextArgs, TranslateResult, TranslateFileArgs, Segment } from 'libs/utils/type';

type Json = Record<string, any>;

function extractJsonArray(s: string): any[] {
    // Bóc JSON array kể cả khi bị bọc ```json ... ```
    const fenced = s.match(/```json\s*([\s\S]*?)```/i);
    const raw = fenced ? fenced[1] : s.trim();
    // Cố gắng lấy mảng ngoài cùng
    const start = raw.indexOf('[');
    const end = raw.lastIndexOf(']');
    const jsonStr = start >= 0 && end >= 0 ? raw.slice(start, end + 1) : raw;
    return JSON.parse(jsonStr);
}

@Injectable()
export class GoogleProvider implements AiProviderTesterAndTranslator {
    private static readonly DEFAULT_BASE = 'https://generativelanguage.googleapis.com/v1beta';

    private buildUrl(model: string, base?: string): string {
        const b = (base?.trim() || GoogleProvider.DEFAULT_BASE).replace(/\/+$/, '');
        return `${b}/models/${encodeURIComponent(model)}:generateContent`;
    }

    private headers(apiKey: string): Record<string, string> {
        return { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey };
    }

    private async postJson(url: string, headers: Record<string, string>, body: Json, timeoutMs = 10_000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const t0 = Date.now();
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers,
                body: JSON.stringify(body),
                signal: controller.signal,
            } as any);
            const latency = Date.now() - t0;
            const text = await res.text();
            let data: any; try { data = JSON.parse(text); } catch { data = undefined; }
            return { res, latency, text, data };
        } finally {
            clearTimeout(timer);
        }
    }

    private pickGeminiText(data: any): string {
        const parts = data?.candidates?.[0]?.content?.parts;
        if (Array.isArray(parts)) return parts.map((p: any) => p?.text || '').join('');
        return data?.candidates?.[0]?.output ?? '';
    }

    private normalizeGlossary(text: string, glossary?: Record<string, string>, limit = 100) {
        if (!glossary) return undefined;
        const lowered = text.toLowerCase();
        const filtered = Object
            .entries(glossary)
            .filter(([k]) => lowered.includes(String(k).toLowerCase()))
            .slice(0, limit);
        return filtered.length ? Object.fromEntries(filtered) : undefined;
    }

    async testConnection(dto: CreateAIModelDto): Promise<AiTestResult> {
        const url = this.buildUrl(dto.name_model, dto.custom_endPoint);
        const headers = this.headers(dto.api_key);

        const body = {
            contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
            generationConfig: {
                maxOutputTokens: Math.min(10, Math.max(1, dto.max_token)),
                temperature: dto.temperature,
                topP: dto.top_p,
            },
        };

        try {
            const { res, latency, text, data } = await this.postJson(url, headers, body);

            if (!res.ok) {
                const msg = data?.error?.message || text.slice(0, 400) || 'Request failed';
                const code =
                    res.status === 401 ? 'UNAUTHORIZED' :
                        res.status === 403 ? 'FORBIDDEN' :
                            res.status === 429 ? 'RATE_LIMIT' :
                                'REQUEST_FAILED';

                return {
                    ok: false,
                    provider: dto.provider,
                    name_model: dto.name_model,
                    custom_endPoint: url,
                    status: res.status,
                    latencyMs: latency,
                    error: { code, message: msg },
                };
            }

            const sample = this.pickGeminiText(data);
            return {
                ok: true,
                provider: dto.provider,
                name_model: dto.name_model,
                custom_endPoint: url,
                status: res.status,
                latencyMs: latency,
                sampleOutput: String(sample || '').slice(0, 120),
            };
        } catch (err: any) {
            return {
                ok: false,
                provider: dto.provider,
                name_model: dto.name_model,
                custom_endPoint: url,
                status: 0,
                latencyMs: 0,
                error: { code: err?.name || 'NETWORK_ERROR', message: err?.message || 'Network/timeout error' },
            };
        }
    }

    async translateText(args: TranslateTextArgs): Promise<TranslateResult> {
        const {
            apiKey, name_model, custom_endPoint,
            text, sourceLang = 'auto', targetLang,
            glossary, prompt_text,
            temperature = 0.2, top_p = 0.9, max_token = 512,
        } = args;

        if (!text?.trim()) {
            return { translated_text: '', raw: { note: 'empty source text' } };
        }

        const filteredGlossary = this.normalizeGlossary(text, glossary);

        const url = this.buildUrl(name_model, custom_endPoint);
        const headers = this.headers(apiKey);

        const instruction =
            `Translate the text from ${sourceLang === 'auto' ? 'auto-detected language' : sourceLang} to ${targetLang}.
            Use the glossary strictly when a term appears.
            Glossary JSON: ${filteredGlossary ? JSON.stringify(filteredGlossary) : '{}'},
            Prompt: ${prompt_text} Additional instructions (MUST NOT override language direction or glossary rules):,
            Return ONLY the translated text, no explanations.`;

        const body = {
            contents: [{ role: 'user', parts: [{ text: instruction + '\n\n---\n' + text }] }],
            generationConfig: {
                maxOutputTokens: Math.max(1, Math.min(8192, max_token)),
                temperature,
                topP: top_p,
            },
        };

        const { res, data, text: rawText } = await this.postJson(url, headers, body, 20_000);

        if (!res.ok) {
            const msg = data?.error?.message || rawText.slice(0, 400) || 'Gemini request failed';
            throw new Error(msg);
        }

        const translated = this.pickGeminiText(data);
        return { translated_text: String(translated || '').trim(), raw: data };
    }

    async translateFile(args: TranslateFileArgs): Promise<{ segments: Segment[]; raw: any }> {
        const {
            apiKey, name_model, custom_endPoint,
            buffer, filename, mimeType,
            sourceLang = 'auto', targetLang,
            translation_memory, prompt_text,
            temperature = 0.2, top_p = 0.9, max_token = 4096,
        } = args;

        if (mimeType !== 'application/pdf') {
            throw new Error(`translateDocumentUpload expects PDF; got ${mimeType}`);
        }

        // 1) Upload Files API (resumable)
        const BASE = (custom_endPoint?.trim() || GoogleProvider.DEFAULT_BASE).replace(/\/+$/, '');
        const startRes = await fetch(`${BASE.replace(/\/v1beta$/, '')}/upload/v1beta/files?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'X-Goog-Upload-Protocol': 'resumable',
                'X-Goog-Upload-Command': 'start',
                'X-Goog-Upload-Header-Content-Length': String(buffer.length),
                'X-Goog-Upload-Header-Content-Type': mimeType,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ file: { display_name: filename || 'document.pdf' } }),
        } as any);
        if (!startRes.ok) {
            const msg = await startRes.text();
            throw new Error(`Start upload failed: ${msg}`);
        }
        const uploadUrl = startRes.headers.get('x-goog-upload-url');
        if (!uploadUrl) throw new Error('Upload URL missing');

        const upRes = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
                'X-Goog-Upload-Offset': '0',
                'X-Goog-Upload-Command': 'upload, finalize',
                'Content-Length': String(buffer.length),
            },
            body: buffer,
        } as any);
        const fileInfo = await upRes.json().catch(() => ({}));
        const file = fileInfo?.file;
        if (!upRes.ok || !file?.uri) {
            throw new Error(`Finalize upload failed: ${JSON.stringify(fileInfo)}`);
        }

        // 2) Gọi generateContent -> yêu cầu JSON segment
        const genUrl = this.buildUrl(name_model, BASE);
        const tmJson = translation_memory ? JSON.stringify(translation_memory) : '{}';
        const systemText = [
            `You are a professional translator.`,
            `Translate the attached PDF from ${sourceLang === 'auto' ? 'auto-detected language' : sourceLang} to ${targetLang}.`,
            `Use translation memory strictly when a source phrase appears.`,
            `Translation Memory JSON: ${tmJson}`,
            prompt_text && `User preferences (do not override language direction or TM rules):\n${String(prompt_text).slice(0, 2000)}`,
            `Return ONLY valid JSON array of items: [{"key":"seg-1","original":"<original paragraph>","translated":"<translated paragraph>"}].`,
            `Preserve paragraph order. No extra commentary.`,
        ].filter(Boolean).join('\n');

        const body = {
            systemInstruction: { parts: [{ text: systemText }] },
            contents: [
                {
                    role: 'user', parts: [
                        { text: 'Translate the attached document and output JSON as instructed.' },
                        { file_data: { file_uri: file.uri, mime_type: 'application/pdf' } },
                    ]
                },
            ],
            generationConfig: {
                maxOutputTokens: Math.min(8192, Math.max(1024, max_token)),
                temperature,
                topP: top_p,
            },
        };

        const { res, text, data } = await this.postJson(genUrl, this.headers(apiKey), body, 120_000);
        if (!res.ok) {
            const msg = data?.error?.message || text.slice(0, 400) || 'Gemini request failed';
            throw new Error(msg);
        }

        const modelOut =
            this.pickGeminiText(data) ||
            (Array.isArray(data?.candidates) ? JSON.stringify(data.candidates[0]) : '');

        let segments: Segment[] = [];
        try {
            const arr = extractJsonArray(String(modelOut));
            segments = arr.map((it: any, i: number) => ({
                key: String(it?.key ?? `seg-${i + 1}`),
                original: String(it?.original ?? '').trim(),
                translated: String(it?.translated ?? '').trim(),
            }));
        } catch {
            // fallback: gói vào 1 segment
            segments = [{
                key: 'seg-1',
                original: '[unparsed JSON] See raw output.',
                translated: String(modelOut || '').trim(),
            }];
        }

        return { segments, raw: { file, data } };
    }
}
