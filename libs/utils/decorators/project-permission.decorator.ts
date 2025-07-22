import { SetMetadata } from "@nestjs/common";
import { ProjectRolePermissionType } from "../enum";

export const PROJECT_PERMISSIONS_KEY = 'project_permissions';
export const ProjectPermissions = (permission: ProjectRolePermissionType[]) => SetMetadata(PROJECT_PERMISSIONS_KEY, permission);