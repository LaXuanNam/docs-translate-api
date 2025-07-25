import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
  Validate,
} from 'class-validator';
import { CustomValidateIsPassword } from 'libs/utils/pipes/validation.pipe';
import { ApiProperty } from '@nestjs/swagger';

export class CoreUserLoginDto {
  @ApiProperty({
    description: 'User email address, should be a valid email format',
    example: 'user@example.com',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  name: string;
}
