import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, MaxLength } from "class-validator";
import { Status_text } from "libs/utils/enum";

export class TextTranslationDto {
    @ApiPropertyOptional({
        description: "Project ID",
        example: 1,
        type: Number
    })
    @IsOptional()
    @IsPositive({ message: "Project ID must be a positive number" })
    @IsNumber({}, { message: "Project ID must be a number" })
    project_id?: number;

    @ApiProperty({
        description: "Text to translate",
        example: "hello",
        type: String
    })
    @IsString({ message: "Text must be a string" })
    @IsNotEmpty({ message: "Text is required" })
    text: string;

    @ApiPropertyOptional({
        description: "Source language ID",
        example: 1,
        type: Number
    })
    @IsOptional()
    @IsPositive({ message: "Source language ID must be a positive number" })
    @IsNumber({}, { message: "Source language ID must be a number" })
    source_lang_id?: number;

    @ApiProperty({
        description: "Target language ID",
        example: 2,
        type: Number
    })
    @IsPositive({ message: "Target language ID must be a positive number" })
    @IsNumber({}, { message: "Target language ID must be a number" })
    target_lang_id: number;

    @ApiPropertyOptional({
        description: "Dossier ID",
        example: 2,
        type: Number
    })
    @IsOptional()
    @IsPositive({ message: "Dossier ID must be a positive number" })
    @IsNumber({}, { message: "Dossier ID must be a number" })
    dossier_id?: number;

    @ApiProperty({
        description: "AI module ID",
        example: 1,
        type: Number
    })
    @IsOptional()
    @IsPositive({ message: "AI module ID must be a positive number" })
    @IsNumber({}, { message: "AI module ID must be a number" })
    ai_module_id?: number;

    @ApiPropertyOptional({
        description: "Prompt for translation",
        example: "Dịch text",
        type: String
    })
    @IsOptional()
    @IsString({ message: "Prompt text must be a string" })
    @IsNotEmpty({ message: "Prompt text is required" })
    @MaxLength(1000, { message: "Prompt text must be at most 1000 characters" })
    prompt_text?: string;

    @ApiPropertyOptional({
        description: "Translation status",
        example: "COMPLETED",
        enum: Status_text
    })
    @IsOptional()
    @IsEnum(Status_text, { message: "Invalid status" })
    status?: Status_text;

    @ApiPropertyOptional({
        description: "Project description",
        example: "This project is for translating technical manuals and user guides.",
        type: String
    })
    @IsOptional()
    @IsString({ message: "Description must be a string" })
    @IsNotEmpty({ message: "Description is required" })
    description?: string;
}
