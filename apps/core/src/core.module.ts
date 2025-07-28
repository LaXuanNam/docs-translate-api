import { MiddlewareConsumer, Module, RequestMethod } from '@nestjs/common';
import { CacheModule } from 'libs/modules/cache/cache.module';
import { ClsModule } from 'libs/modules/cls/cls.module';
import { ConfigModule } from 'libs/modules/config/config.module';
import { LoggerModule } from 'libs/modules/logger/logger.module';
import { PrismaModule } from 'libs/modules/prisma/prisma.module';
import { QueueModule } from 'libs/modules/queue/queue.module';
import { RedlockModule } from 'libs/modules/redlock/redlock.module';
import { AuthModule } from './modules/auth/auth.module';
import { CoreConfigService } from './modules/config/core-config.service';
import { HealthModule } from './modules/health/health.module';
import { UserModule } from './modules/users/user.module';
import { LogActionMiddleware } from 'libs/utils/middlewares/log-action.middleware';
import { InitDataModule } from 'libs/modules/init-data/init-data.module';
import { FileTranslationModule } from './modules/file-translation/file-translation.module';
import { ProjectModule } from './modules/project/project.module';
import { TextTranslationModule } from './modules/text-translation/text-translation.module';
import { MulterModule } from '@nestjs/platform-express';
import { UserGlossaryModule } from './modules/user-glossary/user-glossary.module';
import { SettingModule } from './modules/settings/setting.module';
import { AIModelModule } from './modules/AI-model/AI-model.module';
import { ScheduleModule } from '@nestjs/schedule';
import { CleanUpService } from './modules/project/services/clean-up.service';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { TranslationMemoryModule } from './modules/translation-memory/translation-memory.module';
import { DossierModule } from './modules/dossier/dossier.module';

const applications = [
  HealthModule,
  AuthModule,
  UserModule,
  UserGlossaryModule,
  SettingModule,
  AIModelModule,
  TranslationMemoryModule,
  DossierModule
];

@Module({
  imports: [
    MulterModule.register({ dest: './uploads' }),
    InitDataModule,
    LoggerModule,
    ConfigModule.register({
      envFilePath: './apps/core/.env',
      provider: [CoreConfigService],
      exports: [CoreConfigService],
    }),
    ClsModule,
    CacheModule,
    RedlockModule,
    QueueModule,
    PrismaModule.forRootAsync({
      isGlobal: true,
      useFactory: () => {
        return {
          prismaOptions: {
            log: ['error'],
          },
        };
      },
    }),
    ...applications,
    FileTranslationModule,
    ProjectModule,
    TextTranslationModule,
    ScheduleModule.forRoot(),
    DashboardModule,
  ],
  providers: [CleanUpService],
})
export class CoreModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LogActionMiddleware).forRoutes('*');
  }
}
