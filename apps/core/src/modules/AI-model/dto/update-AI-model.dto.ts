import { PartialType } from "@nestjs/mapped-types";
import { CreateAIModelDto } from "./create-AI-model.dto";

export class UpdateAIModelDto extends PartialType(CreateAIModelDto) {}