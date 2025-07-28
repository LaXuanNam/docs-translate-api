import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsNumber, IsOptional } from "class-validator";

export class AddResourceDto {
    @ApiPropertyOptional({
        description: 'List of glossary IDs',
        example: [1, 2]
    })
    @IsOptional()
    @IsArray({ message: 'Glossary IDs must be an array of numbers' })
    @IsNumber({}, { each: true, message: 'Each glossary ID must be a number' })
    glossary_ids?: number[];

    @ApiPropertyOptional({
        description: 'List of translation memory IDs',
        example: [1, 2]
    })
    @IsOptional()
    @IsArray({ message: 'Translation memory IDs must be an array of numbers' })
    @IsNumber({}, { each: true, message: 'Each translation memory ID must be a number' })
    tm_ids?: number[];
}