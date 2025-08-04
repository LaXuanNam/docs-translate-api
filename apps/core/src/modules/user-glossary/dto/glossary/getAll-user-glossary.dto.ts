import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import { Field_directory } from "libs/utils/enum";
import { DefaultPaginationDto } from "libs/utils/pagination/pagination.dto";

export class GetAllUserGlossaryDto extends DefaultPaginationDto {
  @IsOptional()
  @IsEnum(Field_directory, 
    { message: 'Category must be one of these "ENGINEERING", "LEGAL", "HEALTHCARE", "BUSINESS", "MARKETING", "FINANCE", "EDUCATION"' })
  category?: Field_directory;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Search condition must be at most 500 characters long' })
  search?: string;

  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;
}