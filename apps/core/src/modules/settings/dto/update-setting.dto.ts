import { IsBoolean, IsEnum, IsOptional, IsPositive } from "class-validator";
import { LanguageCode } from "libs/utils/enum";

export class UpdateSettingDto {
  @IsOptional()
  @IsBoolean()
  auto_save?: boolean;

  @IsOptional()
  @IsBoolean()
  notifications?: boolean;

    @IsOptional()
    @IsEnum(LanguageCode, { message: "Default Language must be one of these: 'vi', 'en', 'ja', 'ko', 'zh', 'fr', 'de'"})
    default_language?: LanguageCode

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
