import {
    IsEnum,
  isEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { AIModelProvider } from 'libs/utils/enum';
import { isFloat32Array } from 'util/types';

export class CreateAIModelDto {
  @ApiProperty({
    description: 'AI Model name',
    example: 'GPT-4',
  })
  @IsNotEmpty()
  @IsString()
  name_model: string;

  @ApiProperty({
    description: 'AI Model provider',
    example: 'OpenAI',
  })
  @IsNotEmpty()
  @IsEnum(AIModelProvider, { message: 'provider must be one of these: "OpenAI", "Anthropic", "Google", "Groq", "xAI"' })
  provider: AIModelProvider;

  @ApiProperty({
    description: 'api key',
    example: 'fskdflasdhasdsaanvzbcjd',
  })
  @IsNotEmpty()
  @IsString()
  api_key: string;

  @ApiProperty({
    description: 'custom endpoint',
    example: 'https://api.example.com/v1',
  })
  @IsOptional()
  @IsString()
  custom_endPoint?: string

  @ApiProperty({
    description: 'Max token',
    example: '4096',
  })
  @IsNotEmpty()
  @IsPositive()
  max_token: number

  @ApiProperty({
    description: 'Temperature',
    example: '0.7',
  })
  @IsNotEmpty()
  @IsNumber({}, { message: 'Temperature must be a number' })
  @Min(0, { message: 'Temperature must be non-negative' })
  temperature: number

  @ApiProperty({
    description: 'Top p',
    example: '0.9',
  })
  @IsNotEmpty()
  @IsNumber({}, { message: 'top p must be a number' })
  @Min(0, { message: 'top p must be non-negative' })
  top_p: number
}
