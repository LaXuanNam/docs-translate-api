import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { LanguageName } from 'libs/utils/enum';

export class UpdateSettingDto {
  @IsOptional()
  @IsBoolean()
  auto_save?: boolean;

  @IsOptional()
  @IsBoolean()
  notifications?: boolean;

  @IsOptional()
  @IsString()
  default_language?: LanguageName;

  @IsOptional()
  @IsPositive()
  maximum_file_size?: number;

  @IsOptional()
  @IsPositive()
  session_time_out?: number;

  @IsOptional()
  @IsBoolean()
  audit_log?: boolean;

  @IsOptional()
  @IsBoolean()
  two_FA?: boolean;
}
