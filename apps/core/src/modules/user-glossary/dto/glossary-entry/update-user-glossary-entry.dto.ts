import { PartialType } from "@nestjs/mapped-types";
import { CreateUserGlossaryEntryDto } from "./create-user-glossary-entry.dto";

export class UpdateUserGlossaryEntryDto extends PartialType(CreateUserGlossaryEntryDto) {}