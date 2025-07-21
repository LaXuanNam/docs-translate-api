import { SetMetadata } from '@nestjs/common';
import { PermissionTypeOfSystem } from '../enum';

export const Permissions = (permissions: PermissionTypeOfSystem[]) => SetMetadata('permissions', permissions);
