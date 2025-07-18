import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import { Glossary_Category, Status } from "libs/utils/enum";
import { DefaultPaginationDto } from "libs/utils/pagination/pagination.dto";

export class GetAllUserGlossaryDto extends DefaultPaginationDto {
  @IsOptional()
  @IsEnum(Glossary_Category, 
    { message: 'Category must be one of these "ENGINEERING", "LEGAL", "HEALTHCARE", "BUSINESS", "MARKETING", "FINANCE"' })
  category?: Glossary_Category;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Search condition must be at most 500 characters long' })
  search?: string;

  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;
}