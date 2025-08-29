import { Injectable } from '@nestjs/common';
import { ConfigService } from 'libs/modules/config/config.service';

@Injectable()
export class CoreConfigService extends ConfigService {
  authentication = {
    secret: this.getOrThrow('AUTH_SECRET_KEY'),
    accessExpireTime: +this.get('AUTH_ACCESS_EXP_TIME') || 86400,
    refreshExpireTime: +this.get('AUTH_REFRESH_EXP_TIME') || 86400,
    adminEmail: this.get('ADMIN_EMAIL'),
    adminPassword: this.get('ADMIN_PASSWORD'),
  };

  azure = {
    tenantId: this.getOrThrow('MICROSOFT_AZURE_TENANT_ID'),
    clientId: this.getOrThrow('MICROSOFT_AZURE_CLIENT_ID'),
    clientSecret: this.getOrThrow('MICROSOFT_AZURE_CLIENT_SECRET'),
    redirectUri: this.getOrThrow('MICROSOFT_AZURE_REDIRECT_URI'),
  }

  aws = {
    awsRegion: this.getOrThrow('AWS_REGION'),
    awsBucket: this.getOrThrow('AWS_BUCKET'),
    awsAccessKeyId: this.getOrThrow('AWS_ACCESS_KEY_ID'),
    awsSecretAccessKey: this.getOrThrow('AWS_SECRET_ACCESS_KEY'),
  }

  database = {
    url: this.getOrThrow('DATABASE_URL'),
  };

  api = {
    apiBaseUrlAiText: this.getOrThrow('API_BASE_URL_AI_TEXT'),
    apiBaseUrlAiFile: this.getOrThrow('API_BASE_URL_AI_FILE'),
    frontendRedirectUrl: this.getOrThrow('FRONTEND_REDIRECT_URL'),
  };
}
