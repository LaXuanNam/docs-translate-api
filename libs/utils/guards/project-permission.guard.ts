import {
    CanActivate,
    ExecutionContext,
    Injectable,
    ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ProjectRolePermissionType } from '@prisma/client';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { PROJECT_PERMISSIONS_KEY } from '../decorators/project-permission.decorator';

@Injectable()
export class ProjectPermissionGuard implements CanActivate {
    constructor(
        private reflector: Reflector,
        private prisma: PrismaService,
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const requiredPermissions = this.reflector.getAllAndOverride<ProjectRolePermissionType[]>(
            PROJECT_PERMISSIONS_KEY,
            [context.getHandler(), context.getClass()],
        );

        if (!requiredPermissions || requiredPermissions.length === 0) {
            return true;
        }

        const request = context.switchToHttp().getRequest();
        const user = request.user;
        const project_id = +request.params.project_id || +request.body.project_id;

        if (!user || !project_id) {
            throw new ForbiddenException('Missing user or project context');
        }

        const member = await this.prisma.projectMember.findFirst({
            where: {
                user_id: user.user_id,
                project_id: project_id,
                deleted_at: null,
            },
            include: {
                project_role: {
                    include: {
                        project_role_permissions: {
                            include: {
                                project_permissions: true,
                            },
                        },
                    },
                },
            },
        });

        if (!member) {
            throw new ForbiddenException('User is not a project member');
        }

        const userPermissions = member.project_role.project_role_permissions.map(
            (pr) => pr.project_permissions.permission_type,
        );

        const hasAll = requiredPermissions.every((perm) =>
            userPermissions.includes(perm),
        );

        if (!hasAll) {
            throw new ForbiddenException('Insufficient project permissions');
        }

        return true;
    }
}