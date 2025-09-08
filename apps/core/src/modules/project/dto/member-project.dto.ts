import { IsEmail, IsEnum, IsNotEmpty } from "class-validator";
import { ProjectRoleType } from "libs/utils/enum";

export class MemberProjectDto {
    @IsNotEmpty()
    project_id: number;

    @IsEmail()
    email: string;

    @IsEnum(ProjectRoleType)
    role?: ProjectRoleType;
};