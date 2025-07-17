import { IsArray, IsBoolean, IsObject, IsOptional, IsString } from 'class-validator';

class TranslatedTextItemDto {
    @IsString()
    key: string;

    @IsString()
    original: string;

    @IsString()
    translated: string;
}

class TranslatedDto {
    @IsString()
    req_id: string;

    @IsArray()
    text: TranslatedTextItemDto[];

    @IsString()
    @IsOptional()
    img_text: string;
}

export class EditFileTranslateDto {
    @IsString()
    file_name: string;

    @IsObject()
    translated: TranslatedDto;

    @IsString()
    lang: string;

    @IsBoolean()
    is_new_api: boolean;
}