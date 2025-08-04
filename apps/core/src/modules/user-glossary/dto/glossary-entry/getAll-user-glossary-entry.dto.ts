import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import { Field_directory } from "libs/utils/enum";
import { DefaultPaginationDto } from "libs/utils/pagination/pagination.dto";

export class GetAllUserGlossaryEntryDto extends DefaultPaginationDto {
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Search condition must be at most 500 characters long' })
  search?: string;

  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;
}