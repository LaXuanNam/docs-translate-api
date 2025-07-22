import { IsString, IsNumber, IsOptional, IsDate, IsEnum } from 'class-validator';
import { Status_file } from 'libs/utils/enum';

export class CreateFileTranslationDto {
    @IsString()
    key: string;

    @IsString()
    file_name: string;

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

    @IsOptional()
    @IsNumber()
    ai_module_id?: number;

    @IsNumber()
    size: number;

    @IsEnum(Status_file)
    status?: Status_file;
}
