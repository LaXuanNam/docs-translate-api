import { PartialType } from "@nestjs/mapped-types";
import { CreateUserGlossaryDto } from "./create-user-glossary.dto";

export class UpdateUserGlossaryDto extends PartialType(CreateUserGlossaryDto) {}