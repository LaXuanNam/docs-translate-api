import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, MaxLength } from "class-validator";
import { Field_directory, Tone, Formality } from "libs/utils/enum";

export class CreateDossierDto {
    @ApiProperty({
        description: 'Dossier name',
        example: 'Technical Documentation'
    })
    @IsString({ message: 'Dossier name must be a string' })
    @IsNotEmpty({ message: 'Dossier name is required' })
    dossier_name: string;

    @ApiPropertyOptional({
        description: 'Dossier description',
        example: 'This dossier is for translating technical manuals and user guides.'
    })
    @IsOptional()
    @IsString({ message: 'Description must be a string' })
    @MaxLength(1000, { message: 'Description must be at most 1000 characters' })
    description?: string;

    @ApiProperty({
        description: 'Dossier field/category',
        example: 'ENGINEERING',
        enum: Field_directory
    })
    @IsEnum(Field_directory, { message: 'Invalid field' })
    @IsNotEmpty({ message: 'Field is required' })
    field: Field_directory;

    @ApiProperty({
        description: 'Source language ID',
        example: 1,
        type: Number
    })
    @IsPositive({ message: 'Source language ID must be a positive number' })
    source_lang_id: number;

    @ApiProperty({
        description: 'Target language ID',
        example: 2,
        type: Number
    })
    @IsPositive({ message: 'Target language ID must be a positive number' })
    target_lang_id: number;

    @ApiProperty({
        description: 'Translation tone',
        example: 'PROFESSIONAL',
        enum: Tone
    })
    @IsEnum(Tone, { message: 'Invalid tone' })
    tone: Tone;

    @ApiProperty({
        description: 'Formality level',
        example: 'FORMAL',
        enum: Formality
    })
    @IsEnum(Formality, { message: 'Invalid formality' })
    formality: Formality;

    @ApiPropertyOptional({
        description: 'Custom instructions for AI',
        example: 'Do not translate abbreviations.'
    })
    @IsOptional()
    @IsString({ message: 'Custom instructions must be a string' })
    @MaxLength(1000, { message: 'Custom instructions must be at most 1000 characters' })
    custom_instructions?: string;

    @ApiPropertyOptional({
        description: 'Set as default dossier',
        example: true,
        default: false
    })
    @IsOptional()
    @IsBoolean({ message: 'isDefault must be boolean' })
    isDefault?: boolean;

    @ApiPropertyOptional({
        description: 'List of glossary IDs',
        example: [1, 2]
    })
    @IsOptional()
    @IsArray({ message: 'Glossary IDs must be an array of numbers' })
    @IsNumber({}, { each: true, message: 'Each glossary ID must be a number' })
    glossary_ids?: number[];

    @ApiPropertyOptional({
        description: 'List of translation memory IDs',
        example: [1, 2]
    })
    @IsOptional()
    @IsArray({ message: 'Translation memory IDs must be an array of numbers' })
    @IsNumber({}, { each: true, message: 'Each translation memory ID must be a number' })
    tm_ids?: number[];

    @ApiPropertyOptional({
        description: 'List of user IDs with viewer permission',
        example: [2, 3]
    })
    @IsOptional()
    @IsArray({ message: 'Viewers must be an array of user IDs' })
    @IsNumber({}, { each: true, message: 'Each viewer user ID must be a number' })
    viewers?: number[];

    @ApiPropertyOptional({
        description: 'List of user IDs with editor permission',
        example: [4, 5]
    })
    @IsOptional()
    @IsArray({ message: 'Editors must be an array of user IDs' })
    @IsNumber({}, { each: true, message: 'Each editor user ID must be a number' })
    editors?: number[];

    @ApiPropertyOptional({
        description: 'List of user IDs with manager permission',
        example: [1]
    })
    @IsOptional()
    @IsArray({ message: 'Managers must be an array of user IDs' })
    @IsNumber({}, { each: true, message: 'Each manager user ID must be a number' })
    managers?: number[];
}
