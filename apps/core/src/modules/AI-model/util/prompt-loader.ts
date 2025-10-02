import { RE } from 'libs/utils';
import { AI_PROMPTS } from './config/ai-prompts';

type DataPrompt = Record<string, any>;

export function getPrompts(): DataPrompt {
    return AI_PROMPTS;
}

export function renderTemplate(tpl: string | string[], vars: DataPrompt): string {
    const renderOne = (s: string) =>
        s.replace(RE.TEMPLATE_VAR_SIMPLE, (_: string, k: string) =>
            vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
        );

    const lines = Array.isArray(tpl) ? tpl : [tpl];
    return lines.map(renderOne).filter(Boolean).join('\n');
}
