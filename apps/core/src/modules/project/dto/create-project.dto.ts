import { ProjectRoleType, Status_project } from "libs/utils/enum";

export class CreateProjectDto {
    project_name: string;
    description: string;
    status?: Status_project;
    created_by: number;
    language_source_id: number;
    language_target_id: number;
    member_ids: { email: string, role: ProjectRoleType }[];
    file_request_ids: number[];
    text_request_ids: number[];
}
