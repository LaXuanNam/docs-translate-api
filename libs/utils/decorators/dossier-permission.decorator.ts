import { SetMetadata } from "@nestjs/common";
import { DossierPermissionType } from "../enum";

export const DOSSIER_PERMISSIONS_KEY = 'dossier_permissions';
export const DossierPermissions = (permission: DossierPermissionType[]) => SetMetadata(DOSSIER_PERMISSIONS_KEY, permission);