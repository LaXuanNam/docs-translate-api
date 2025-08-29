import {
    CanActivate,
    ExecutionContext,
    Injectable,
    ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DossierPermissionType, User } from '@prisma/client';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { DOSSIER_PERMISSIONS_KEY } from '../decorators/dossier-permission.decorator';
import { ContextProvider } from '../providers/context.provider';

@Injectable()
export class DossierPermissionGuard implements CanActivate {
    constructor(
        private reflector: Reflector,
        private prisma: PrismaService,
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const requiredPermissions = this.reflector.getAllAndOverride<DossierPermissionType[]>(
            DOSSIER_PERMISSIONS_KEY,
            [context.getHandler(), context.getClass()],
        );

        if (!requiredPermissions || requiredPermissions.length === 0) {
            return true;
        }

        const request = context.switchToHttp().getRequest();
        const user = request.user;
        const dossier_id = +request.params.dossier_id || +request.body.dossier_id || +request.params.id || +request.body.id || +request.query.dossier_id || +request.query.id;
        console.log('user:', user, 'dossier_id:', dossier_id);
        if (!user) {
            throw new ForbiddenException('Missing user');
        }
        if (!dossier_id) {
            throw new ForbiddenException('Missing dossier context');
        }

        const member = await this.prisma.dossierMember.findFirst({
            where: {
                user_id: user.user_id,
                dossier_id: dossier_id,
            },
            include: {
                dossier_role: {
                    include: {
                        dossier_role_permissions: {
                            include: {
                                dossier_permission: true,
                            },
                        },
                    },
                },
            },
        });

        if (!member) {
            throw new ForbiddenException('User is not a dossier member');
        }

        const userPermissions = member.dossier_role.dossier_role_permissions.map(
            (pr) => pr.dossier_permission.dossier_type,
        );

        const hasAll = requiredPermissions.every((perm) =>
            userPermissions.includes(perm),
        );

        if (!hasAll) {
            throw new ForbiddenException('Insufficient dossier permissions');
        }

        return true;
    }
}
