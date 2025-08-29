import {
  Body,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { User } from '@prisma/client';
import { Auth, AuthRefreshToken } from 'libs/utils';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { ApiResponseCustom } from 'libs/utils/decorators/response-customer.decorator';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { responseSuccessBasic } from 'libs/utils/schema';
import { CoreUserRegisterDto } from './dto/register.dto';
import { AuthService } from './services/auth.service';
import { Response } from 'express';
import {
  responseLoginSuccess,
  responseRegisterFail,
  responseRegisterSuccess,
} from './response/schema';
import { CoreUserLoginDto } from './dto/login.dto';
import { ApiBody } from '@nestjs/swagger';
import { CoreConfigService } from '../config/core-config.service';

@CoreControllers({
  path: 'auth',
  version: '1',
  tag: 'Auth',
})
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly coreConfigService: CoreConfigService,
  ) { }

  @Post('register')
  @ApiResponseCustom([responseRegisterSuccess, responseRegisterFail])
  async register(@Body() body: CoreUserRegisterDto) {
    return this.authService.register(body);
  }

  @Post('login')
  @ApiResponseCustom([responseLoginSuccess])
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: CoreUserLoginDto) {
    return this.authService.login(body);
  }

  @Post('refresh')
  @AuthRefreshToken()
  @HttpCode(HttpStatus.OK)
  async refreshToken() {
    const user = ContextProvider.getAuthUser<User>();

    return this.authService.generateNewToken(user, true);
  }

  @Get('microsoft/login')
  async microsoftLogin(@Res() res: Response) {
    const params = new URLSearchParams({
      client_id: this.coreConfigService.azure.clientId!,
      response_type: 'code',
      redirect_uri: this.coreConfigService.azure.redirectUri!,
      response_mode: 'query',
      scope: 'openid profile email',
    });

    const redirectUrl = `https://login.microsoftonline.com/${this.coreConfigService.azure.tenantId}/oauth2/v2.0/authorize?${params.toString()}`;

    return res.redirect(redirectUrl);
  }

  @Get('microsoft/redirect')
  async microsoftRedirect(@Query('code') code: string, @Res() res: Response) {
    try {
      const loginResult = await this.authService.loginMicrosoft(code);

      const frontendRedirectUrl = this.coreConfigService.api.frontendRedirectUrl || 'http://localhost:3000/dashboard';
      const redirectUrl = `${frontendRedirectUrl}?access_token=${loginResult.accessToken}&refresh_token=${loginResult.refreshToken}`;
      return res.redirect(redirectUrl);
    } catch (err) {
      return res
        .status(400)
        .send({ message: err.message || 'Microsoft login failed' });
    }
  }
}
