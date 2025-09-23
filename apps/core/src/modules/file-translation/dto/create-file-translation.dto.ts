import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsString, IsNumber, IsOptional, IsEnum, IsNotEmpty, IsPositive } from "class-validator";
import { Status_file } from "libs/utils/enum";

export class CreateFileTranslationDto {
    @ApiProperty({
        description: 'File key (unique identifier)',
        example: 'abc123xyz'
    })
    @IsString({ message: 'Key must be a string' })
    @IsNotEmpty({ message: 'Key is required' })
    key: string;

    @ApiProperty({
        description: 'Original file name',
        example: 'document.docx'
    })
    @IsString({ message: 'File name must be a string' })
    @IsNotEmpty({ message: 'File name is required' })
    file_name: string;

    @IsOptional()
    @ApiPropertyOptional({
        description: 'Project ID',
        example: 5,
        type: Number
    })
    @IsNumber({}, { message: 'Project ID must be a number' })
    @IsPositive({ message: 'Project ID must be a positive number' })
    project_id?: number;

    @ApiPropertyOptional({
        description: 'Source language ID',
        example: 1,
        type: Number
    })
    @IsOptional()
    @IsNumber({}, { message: 'Source language ID must be a number' })
    @IsPositive({ message: 'Source language ID must be a positive number' })
    source_lang_id?: number;

    @ApiProperty({
        description: 'Target language ID',
        example: 2,
        type: Number
    })
    @IsNumber({}, { message: 'Target language ID must be a number' })
    @IsPositive({ message: 'Target language ID must be a positive number' })
    target_lang_id: number;

    @ApiPropertyOptional({
        description: 'Prompt for AI translation (optional)',
        example: 'Translate with formal tone.'
    })
    @IsOptional()
    @IsString({ message: 'Prompt text must be a string' })
    prompt_text?: string;

    @ApiPropertyOptional({
        description: 'Dossier ID (optional)',
        example: 7,
        type: Number
    })
    @IsOptional()
    @IsNumber({}, { message: 'Dossier ID must be a number' })
    dossier_id?: number;

    @ApiPropertyOptional({
        description: 'AI module ID (optional)',
        example: 3,
        type: Number
    })
    @IsOptional()
    @IsNumber({}, { message: 'AI module ID must be a number' })
    ai_module_id?: number;

    @ApiProperty({
        description: 'File size (bytes)',
        example: 204800,
        type: Number
    })
    @IsNumber({}, { message: 'Size must be a number' })
    @IsPositive({ message: 'Size must be a positive number' })
    size: number;

    @ApiPropertyOptional({
        description: 'File translation status',
        example: Status_file.UPLOAD,
        enum: Status_file
    })
    @IsOptional()
    @IsEnum(Status_file, { message: 'Invalid status' })
    status?: Status_file;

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
