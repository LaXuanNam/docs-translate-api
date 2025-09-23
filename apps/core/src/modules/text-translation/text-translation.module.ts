import { Module } from '@nestjs/common';
import { TextTranslationService } from './text-translation.service';
import { TextTranslationController } from './text-translation.controller';
import { S3Module } from '../../s3/s3.module';
import { AIModelModule } from '../AI-model/AI-model.module';

@Module({
  imports: [S3Module, AIModelModule],
  controllers: [TextTranslationController],
  providers: [TextTranslationService],
  exports: [TextTranslationService],
})
export class TextTranslationModule { }
