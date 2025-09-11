import { HttpStatus, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ApiException } from 'libs/utils/exception';
import { SystemRole } from '@prisma/client';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { Status, TokenType } from 'libs/utils/enum';
import { CoreConfigService } from '../../config/core-config.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly configService: CoreConfigService,
    private readonly prismaService: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.authentication.secret,
    });
  }

  async validate(args: { user_id: number; email: string; role: SystemRole; type: TokenType }) {
    if (args.type !== TokenType.ACCESS_TOKEN) {
      throw new ApiException('Unauthorize', HttpStatus.UNAUTHORIZED);
    }

    const user = await this.prismaService.user.findFirst({
      where: { user_id: args.user_id, email: args.email, status: Status.ACTIVE, deleted_at: null },
      include: {
        system_roles: {
          include: {
            system_role_permissions: {
              include: { system_permission: true },
            },
          },
        },
      },
    });

    if (!user) {
      throw new ApiException('Unauthorize', HttpStatus.UNAUTHORIZED);
    }

    const permissions = user.system_roles.system_role_permissions.map(
      (rp) => rp.system_permission.permission_type,
    );
    return { ...user, role: user.system_roles.role_name, permissions };
  }

}
