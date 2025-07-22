import { ProjectRoleType } from "libs/utils/enum";

export class MemberProjectDto {
    project_id: number;
    email: string;
    role?: ProjectRoleType;
};