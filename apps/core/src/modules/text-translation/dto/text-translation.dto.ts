import { Status_text } from "libs/utils/enum";

export class TextTranslationDto {
    req_id: string;
    project_id?: number;
    text: string;
    source_lang_id: number;
    target_lang_id: number;
    dossier_id: number;
    ai_module_id: number;
    prompt_text: string;
    status?: Status_text;
}