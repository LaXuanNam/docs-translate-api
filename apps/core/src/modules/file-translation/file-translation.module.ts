import { Module } from '@nestjs/common';
import { FileTranslationService } from './file-translation.service';
import { FileTranslationController } from './file-translation.controller';
import { TextTranslationModule } from '../text-translation/text-translation.module';
import { AIModelModule } from '../AI-model/AI-model.module';

@Module({
  imports: [TextTranslationModule, AIModelModule],
  controllers: [FileTranslationController],
  providers: [FileTranslationService],
  exports: [FileTranslationService],
})
export class FileTranslationModule { }
