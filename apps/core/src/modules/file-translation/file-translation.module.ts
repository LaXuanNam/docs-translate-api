import { Module } from '@nestjs/common';
import { FileTranslationService } from './file-translation.service';
import { FileTranslationController } from './file-translation.controller';

@Module({
  controllers: [FileTranslationController],
  providers: [FileTranslationService],
  exports: [FileTranslationService],
})
export class FileTranslationModule { }
