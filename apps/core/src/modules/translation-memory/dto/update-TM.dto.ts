import { PartialType } from "@nestjs/swagger";
import { CreateTranslationMemoryDto } from "./create-TM.dto";

export class UpdateTranslationMemoryDto extends PartialType(CreateTranslationMemoryDto) {}