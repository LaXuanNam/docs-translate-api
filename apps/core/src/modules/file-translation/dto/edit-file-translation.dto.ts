import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsObject, IsOptional, IsString, ValidateNested } from 'class-validator';

class TranslatedTextItemDto {
    @ApiProperty({
        description: 'Key',
        example: '__TRANS_1__',
    })
    @IsString()
    key: string;

    @ApiProperty({
        description: 'Original',
        example: 'Xin chào',
    })
    @IsString()
    original: string;

    @ApiProperty({
        description: 'Translated',
        example: 'Hello',
    })
    @IsString()
    translated: string;
}

class TranslatedDto {
    @ApiProperty({
        description: 'Request id',
        example: '123456789',
    })
    @IsString()
    req_id: string;

    @ApiProperty({
        description: 'Text',
        type: () => [TranslatedTextItemDto],
        example: [
            { key: 'abc123xyz', original: 'Xin chào', translated: 'Hello' },
            { key: 'def456uvw', original: 'Cảm ơn', translated: 'Thank you' },
        ],
    })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => TranslatedTextItemDto)
    text: TranslatedTextItemDto[];

    @ApiPropertyOptional({
        description: 'Image text',
        example: '',
    })
    @IsOptional()
    @IsString()
    img_text?: string;
}

export class EditFileTranslateDto {
    @ApiProperty({
        description: 'File name',
        example: 'document.docx',
    })
    @IsString()
    file_name: string;

    @ApiProperty({
        description: 'Translated payload',
        type: () => TranslatedDto,
    })
    @ValidateNested()
    @Type(() => TranslatedDto)
    translated: TranslatedDto;

    @ApiProperty({
        description: 'Language',
        example: 'vi',
    })
    @IsString()
    lang: string;

    @ApiProperty({
        description: 'Is new api',
        example: true,
    })
    @IsBoolean()
    is_new_api: boolean;
}