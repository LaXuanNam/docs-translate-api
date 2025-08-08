import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength, MinLength } from "class-validator";
import { Field_directory, LanguageCode } from "libs/utils/enum";

export class CreateUserGlossaryEntryDto {
  @ApiProperty({
    description: 'Terminology needs to be translated',
    example: 'Machine Learning',
  })
  @IsString()
  @IsNotEmpty()
  original_term: string;

  @ApiProperty({
    description: 'The translation of the original term',
    example: 'Học Máy',
  })
  @IsString()
  @IsNotEmpty()
  translated_term: string;

  @ApiProperty({
    description: 'Code of the source language',
    example: 'en',
  })
  @IsEnum(LanguageCode, { message: "Source Language must be one of these: 'vi', 'en', 'ja', 'ko', 'zh', 'fr', 'de'" })
  @IsNotEmpty()
  source_lang: LanguageCode;

  @ApiProperty({
    description: 'Code of the target language',
    example: 'vi',
  })
  @IsEnum(LanguageCode, { message: "Source Language must be one of these: 'vi', 'en', 'ja', 'ko', 'zh', 'fr', 'de'" })
  @IsNotEmpty()
  target_lang: LanguageCode;

  @ApiProperty({
    description:
      'Short description about the original term',
    example: 'Một nhánh của trí tuệ nhân tạo',
  })
  @IsString()
  @MinLength(1, { message: 'Description must be at least 1 characters long' })
  @MaxLength(1000, { message: 'Description must be at most 1000 characters long' })
  @IsOptional()
  description?: string;

  @ApiProperty({
    description:
      'Category of the term',
    example: 'ENGINERRING',
  })
  @IsNotEmpty()
  @IsEnum(Field_directory,
    { message: 'Category must be one of these "ENGINEERING", "LEGAL", "HEALTHCARE", "BUSINESS", "MARKETING", "FINANCE", "EDUCATION"' })
  category: Field_directory
}