import { Module } from '@nestjs/common';
import { TextTranslationService } from './text-translation.service';
import { TextTranslationController } from './text-translation.controller';

@Module({
  controllers: [TextTranslationController],
  providers: [TextTranslationService],
  exports: [TextTranslationService],
})
export class TextTranslationModule { }
