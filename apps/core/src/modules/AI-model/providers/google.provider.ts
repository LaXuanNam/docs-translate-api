import { Injectable } from '@nestjs/common';
import { AiProviderTesterAndTranslator } from './ai-provider.interface';
import { CreateAIModelDto } from '../dto/create-AI-model.dto';
import { AiTestResult, TranslateTextArgs, TranslateResult, TranslateFileArgs, Segment } from 'libs/utils/type';
import { RE } from 'libs/utils';
import { getPrompts, renderTemplate } from '../util/prompt-loader';

type Json = Record<string, any>;

function stripFences(input: string): string {
    const cleanedText = String(input ?? '').replace(RE.BOM_START, '');
    const fences = Array.from(cleanedText.matchAll(RE.CODE_FENCE_JSON));
    return (fences.length ? fences.map(m => m[1]).sort((a, b) => b.length - a.length)[0] : cleanedText).trim();
}

function salvageJsonArrayObjects(s: string): { objects: string[]; complete: boolean } {
    const start = s.indexOf('[');
    if (start < 0) return { objects: [], complete: false };

    let i = start + 1;
    let inStr = false, esc = false;
    const objs: string[] = [];

    const skipWsComma = () => {
        while (i < s.length && RE.WS_OR_COMMA.test(s[i])) i++;
    };

    const sliceBalancedObject = (): string | null => {
        if (s[i] !== '{') return null;
        let depth = 0, j = i;
        for (; j < s.length; j++) {
            const ch = s[j];
            if (inStr) {
                if (esc) esc = false;
                else if (ch === '\\') esc = true;
                else if (ch === '"') inStr = false;
            } else {
                if (ch === '"') inStr = true;
                else if (ch === '{') depth++;
                else if (ch === '}') { depth--; if (depth === 0) { const end = j + 1; return s.slice(i, end); } }
            }
        }
        return null;
    };

    while (i < s.length) {
        skipWsComma();
        if (i >= s.length) break;
        if (s[i] === ']') return { objects: objs, complete: true };
        if (s[i] !== '{') break;

        const obj = sliceBalancedObject();
        if (!obj) return { objects: objs, complete: false };
        objs.push(obj);
        i += obj.length;
        skipWsComma();
        if (i < s.length && s[i] === ']') return { objects: objs, complete: true };
    }
    return { objects: objs, complete: false };
}

function extractJsonArrayOrSalvage(input: string): { arr: any[]; complete: boolean } {
    const raw = stripFences(input);

    const firstBracket = raw.indexOf('['), lastBracket = raw.lastIndexOf(']');
    if (firstBracket >= 0 && lastBracket > firstBracket) {
        const slice = raw.slice(firstBracket, lastBracket + 1);
        try {
            const arr = JSON.parse(slice);
            if (Array.isArray(arr)) return { arr, complete: true };
        } catch {
            try {
                const arr = JSON.parse(slice.replace(RE.TRAILING_COMMA_IN_JSON, '$1'));
                if (Array.isArray(arr)) return { arr, complete: true };
            } catch { }
        }
    }

    const { objects, complete } = salvageJsonArrayObjects(raw);
    if (!objects.length) throw new Error('Cannot parse or salvage JSON array');
    const joined = `[${objects.join(',')}]`;
    const arr = JSON.parse(joined);
    return { arr, complete };
}

@Injectable()
export class GoogleProvider implements AiProviderTesterAndTranslator {
    private static readonly DEFAULT_BASE = 'https://generativelanguage.googleapis.com/v1beta';

    private buildUrl(model: string, base?: string): string {
        const b = (base?.trim() || GoogleProvider.DEFAULT_BASE).replace(RE.TRAILING_SLASHES, '');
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

        const wantsJson = RE.DOCX_JSON_MARKER.test(prompt_text || '');
        const filteredGlossary = this.normalizeGlossary(text, glossary);

        const url = this.buildUrl(name_model, custom_endPoint);
        const headers = this.headers(apiKey);

        const prompts = getPrompts();
        const sourceLangText = sourceLang === 'auto' ? 'auto-detected language' : sourceLang;
        const glossaryJson = JSON.stringify(filteredGlossary ?? {});
        const extra = (prompt_text || '').replace(RE.DOCX_JSON_STRIP, '').trim();

        const baseIntro = renderTemplate(prompts.translateText.baseIntro, {
            sourceLangText, targetLang
        });
        const glossaryPart = renderTemplate(prompts.translateText.glossaryPart, {
            glossaryJson
        });

        const systemText = wantsJson
            ? renderTemplate(prompts.translateText.json, {
                baseIntro, glossaryPart, extra
            })
            : renderTemplate(prompts.translateText.plain, {
                baseIntro, glossaryPart, promptText: (prompt_text || '')
            });

        const body = {
            systemInstruction: { role: 'system', parts: [{ text: systemText }] },
            contents: [{ role: 'user', parts: [{ text }] }],
            generationConfig: {
                maxOutputTokens: Math.max(1, Math.min(8192, max_token)),
                temperature,
                topP: top_p,
                responseMimeType: wantsJson ? 'application/json' : 'text/plain',
            },
        };

        const { res, data, text: rawText } = await this.postJson(url, headers, body, 120_000);

        if (!res.ok) {
            const msg = data?.error?.message || rawText.slice(0, 400) || 'Gemini request failed';
            throw new Error(msg);
        }
        const translated = this.pickGeminiText(data);

        if (!wantsJson) {
            return { translated_text: String(translated || '').trim(), raw: data };
        }

        let rawArr: any[] = [];
        let complete = true;

        try {
            const { arr, complete: c } = extractJsonArrayOrSalvage(translated);
            rawArr = Array.isArray(arr) ? arr : [];
            complete = !!c;
        } catch {
            rawArr = [];
            complete = false;
        }

        const items = rawArr.map((it: any, i: number) => ({
            key: String(it?.key ?? `__TRANS_${i}__`),
            original: String(it?.original ?? '').trim(),
            translated: String(it?.translated ?? '').trim(),
        }));

        if (!complete && items.length === 0) {
            items.push({
                key: '__TRANS_0__',
                original: '',
                translated: String(translated || '').trim(),
            });
        }

        return { translated_text: JSON.stringify(items), raw: data };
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

        const BASE = (custom_endPoint?.trim() || GoogleProvider.DEFAULT_BASE).replace(/\/+$/, '');
        const startRes = await fetch(`${BASE.replace(RE.SUFFIX_V1BETA, '')}/upload/v1beta/files?key=${apiKey}`, {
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

        const genUrl = this.buildUrl(name_model, BASE);
        const prompts = getPrompts();

        const sourceLangText = sourceLang === 'auto' ? 'auto-detected language' : sourceLang;
        const tmJson = translation_memory ? JSON.stringify(translation_memory) : '{}';
        const userPreferences = prompt_text
            ? `User preferences (do not override language direction or TM rules):\n${String(prompt_text).slice(0, 2000)}`
            : '';

        const systemText = renderTemplate(prompts.translateFile.json, {
            sourceLangText,
            targetLang,
            tmJson,
            userPreferences
        });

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
            const { arr, complete } = extractJsonArrayOrSalvage(modelOut);
            segments = arr.map((it: any, i: number) => ({
                key: String(it?.key ?? `__TRANS_${i}__`),
                original: String(it?.original ?? '').trim(),
                translated: String(it?.translated ?? '').trim(),
            }));
            if (!complete) {
                console.warn('[translateFile] JSON was truncated; salvaged', segments.length, 'items');
            }
        } catch {
            segments = [{
                key: '__TRANS_0__',
                original: '[unparsed JSON] See raw output.',
                translated: String(modelOut || '').trim(),
            }];
        }

        return { segments, raw: { file, data } };
    }
}
