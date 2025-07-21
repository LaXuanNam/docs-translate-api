import { PartialType } from "@nestjs/swagger";
import { CreateUserDto } from "./create-user.dto";
import { IsEnum, IsOptional } from "class-validator";
import { Status } from "libs/utils/enum";

export class UpdateUserDto extends PartialType(CreateUserDto) {
    @IsOptional()
    @IsEnum(Status, { message: "Status must be either 'ACTIVE' or 'INACTIVE'" })
    status: Status
}