import { IsOptional, IsString } from "class-validator";
import { DefaultPaginationDto } from "libs/utils/pagination/pagination.dto";

export class getAllTranslationMemoryDto extends DefaultPaginationDto {
    @IsOptional()
    @IsString()
    search?: string
}