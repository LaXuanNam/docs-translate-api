import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength, MinLength } from "class-validator";
import { Glossary_Category } from "libs/utils/enum";

export class CreateUserGlossaryDto {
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
    description: 'ID of the source language',
    example: '1',
  })
  @IsPositive()
  @IsNotEmpty()
  source_lang_id: number;

  @ApiProperty({
    description: 'ID of the target language',
    example: '2',
  })
  @IsPositive()
  @IsNotEmpty()
  target_lang_id: number;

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
    example: 'Engineering',
  })
  @IsString()
  @IsNotEmpty()
  category: Glossary_Category
}