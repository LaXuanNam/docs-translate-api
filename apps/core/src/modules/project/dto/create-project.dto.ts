import { IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { ProjectRoleType, Status_project } from "libs/utils/enum";

export class CreateProjectDto {
    @IsNotEmpty()
    @IsString()
    project_name: string;

    @IsNotEmpty()
    @IsString()
    description: string;

    @IsEnum(Status_project)
    status: Status_project;

    @IsOptional()
    member_ids?: { email: string, role: ProjectRoleType }[];

    @IsOptional()
    file_request_ids?: number[];

    @IsOptional()
    text_request_ids?: number[];
}
