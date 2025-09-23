import { HttpStatus, Injectable } from '@nestjs/common';
import { SystemRole, Status_user, User } from '@prisma/client';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { ErrorCode } from 'libs/utils/enum';
import { ApiException } from 'libs/utils/exception';
import { generateHash, validateHash } from 'libs/utils/util';
import { CoreUserLoginDto } from '../dto/login.dto';
import { CoreUserRegisterDto } from '../dto/register.dto';
import { TokenService } from './token.service';
import axios from 'axios';
import { CoreConfigService } from '../../config/core-config.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly prismaService: PrismaService,
    private readonly coreConfigService: CoreConfigService,
  ) { }

  async getUserByEmail(email: string) {
    return this.prismaService.user.findFirst({ where: { email, status: Status_user.ACTIVE, deleted_at: null } });
  }
  async register(
    body: CoreUserRegisterDto,
    optional?: {
      isAdmin?: boolean;
    },
  ) {
    const existingUser = await this.getUserByEmail(body.email);

    if (existingUser) {
      throw new ApiException(
        'User existing',
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT,
      );
    }

    const hashedPassword = generateHash(body.password);

    // const newUser = await this.prismaService.user.create({
    //   data: {
    //     name: body.name,
    //     email: body.email,
    //     password: hashedPassword,
    //     role: optional?.isAdmin ? Role.ADMIN : Role.USER,
    //   },
    // });

    // return this.tokenService.signToken(newUser);
  }

  async login(body: CoreUserLoginDto) {
    const user = await this.getUserByEmail(body.email);

    if (!user) {
      throw new ApiException(
        'User not found',
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT,
      );
    }

    await this.prismaService.user.update({
      where: {
        user_id: user.user_id
      },
      data: {
        last_login: new Date()
      }
    });

    return this.tokenService.signToken(user);
  }

  async generateNewToken(user: User, isAccessToken = false) {
    return this.tokenService.signToken(user, isAccessToken);
  }

  async loginMicrosoft(code: string) {
    const param = new URLSearchParams({
      client_id: this.coreConfigService.azure.clientId,
      redirect_uri: this.coreConfigService.azure.redirectUri,
      client_secret: this.coreConfigService.azure.clientSecret,
      scope: 'https://graph.microsoft.com/user.read openid profile email',
      code,
      grant_type: 'authorization_code',

    });
    const responseLogin = await fetch(
      `https://login.microsoftonline.com/${this.coreConfigService.azure.tenantId}/oauth2/v2.0/token`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: param.toString(),
      },
    );

    const result = await responseLogin.json();
    if (!responseLogin.ok) {

      throw new Error(
        `Failed to get token: ${result.error_description || result.error}`,
      );
    }
    const tokenData = result.access_token;

    const responseGraph = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: {
        Authorization: `Bearer ${tokenData}`,
      },
    });

    const userData = await responseGraph.json();

    if (!responseGraph.ok) {
      throw new Error(
        userData.error?.message || 'Failed to fetch user profile from Microsoft Graph'
      );
    }
    const loginResult = await this.login({
      email: userData.mail || userData.userPrincipalName,
      name: userData.displayName,
    });
    return loginResult;
  }
}
