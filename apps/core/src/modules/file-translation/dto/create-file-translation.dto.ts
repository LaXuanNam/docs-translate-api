import { IsString, IsNumber, IsOptional } from 'class-validator';

export class CreateFileTranslationDto {
    @IsString()
    key: string;

    @IsString()
    file_name: string;

    @IsNumber()
    project_id: number;

    @IsNumber()
    source_lang_id: number;

    @IsNumber()
    target_lang_id: number;

    @IsOptional()
    @IsNumber()
    prompt_id?: number;

    @IsOptional()
    @IsNumber()
    dossier_id?: number;

    @IsNumber()
    word_count: number;

    @IsOptional()
    @IsNumber()
    ai_module_id?: number;
}
