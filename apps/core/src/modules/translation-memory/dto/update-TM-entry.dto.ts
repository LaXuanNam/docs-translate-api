import { PartialType } from "@nestjs/swagger";
import { CreateTranslationMemoryEntryDto } from "./create-TM-entry.dto";

export class UpdateTranslationMemoryEntryDto extends PartialType(CreateTranslationMemoryEntryDto) {}