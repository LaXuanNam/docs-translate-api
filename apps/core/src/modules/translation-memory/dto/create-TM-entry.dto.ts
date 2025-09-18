import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsPositive, IsString } from "class-validator";

export class CreateTranslationMemoryEntryDto {
    @ApiProperty({
        description: "Translation Memory Entry's original text",
        example: 'The system will automatically save your progress',
    })
    @IsNotEmpty()
    @IsString()
    original_text: string

    @ApiProperty({
        description: "Translation Memory Entry's translated text",
        example: 'Hệ thống sẽ tự động lưu tiến trình của bạn.',
    })
    @IsNotEmpty()
    @IsString()
    translation_text: string

    @ApiProperty({
        description: "ID of project which will use this entry",
        example: '1',
    })
    @IsOptional()
    @IsPositive()
    project_id?: number
}