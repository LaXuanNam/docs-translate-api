import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { LanguageCode } from "libs/utils/enum";

export class CreateTranslationMemoryDto {
    @ApiProperty({
        description: 'Translation Memory name',
        example: 'Bộ nhớ Kỹ thuật',
    })
    @IsNotEmpty()
    @IsString()
    tm_name: string

    @ApiProperty({
        description: 'Translation Memory description',
        example: 'Bộ nhớ dịch cho tài liệu kỹ thuật và IT',
    })
    @IsOptional()
    @IsString()
    description?: string

    @ApiProperty({
        description: 'Name of the source language',
        example: 'VIETNAMESE',
    })
    @IsNotEmpty()
    @IsEnum(LanguageCode, { message: "Source Language must be one of these: 'vi', 'en', 'ja', 'ko', 'zh', 'fr', 'de'" })
    source_lang: LanguageCode

    @ApiProperty({
        description: 'Name of the target language',
        example: 'ENGLISH',
    })
    @IsNotEmpty()
    @IsEnum(LanguageCode, { message: "Target Language must be one of these: 'vi', 'en', 'ja', 'ko', 'zh', 'fr', 'de'" })
    target_lang: LanguageCode
}