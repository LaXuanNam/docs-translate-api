import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength, MinLength } from "class-validator";
import { Field_directory, LanguageCode } from "libs/utils/enum";

export class CreateUserGlossaryDto {
  @ApiProperty({
    description: 'Name of the glossary',
    example: 'Từ điển API',
  })
  @IsString()
  @IsNotEmpty()
  glossary_name: string;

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
    example: 'ENGINEERING',
  })
  @IsNotEmpty()
  @IsEnum(Field_directory, 
    { message: 'Category must be one of these "ENGINEERING", "LEGAL", "HEALTHCARE", "BUSINESS", "MARKETING", "FINANCE", "EDUCATION"' })
  category: Field_directory
}