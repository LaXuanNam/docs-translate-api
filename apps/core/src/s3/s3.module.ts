import { Module } from '@nestjs/common';
import { S3Client } from '@aws-sdk/client-s3';
import { CoreConfigService } from '../modules/config/core-config.service';

@Module({
  providers: [
    {
      provide: 'S3_CLIENT',
      useFactory: (coreConfigService: CoreConfigService) => {
        return new S3Client({
          region: coreConfigService.aws.awsRegion,
          credentials: {
            accessKeyId: coreConfigService.aws.awsAccessKeyId,
            secretAccessKey: coreConfigService.aws.awsSecretAccessKey
          },
        });
      },
      inject: [CoreConfigService],
    },
  ],
  exports: ['S3_CLIENT'],
})
export class S3Module {}