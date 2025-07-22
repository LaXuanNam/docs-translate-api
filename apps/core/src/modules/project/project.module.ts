import { Module } from '@nestjs/common';
import { ProjectService } from './services/project.service';
import { ProjectController } from './project.controller';
import { TextTranslationModule } from '../text-translation/text-translation.module';
import { FileTranslationModule } from '../file-translation/file-translation.module';

@Module({
  imports: [TextTranslationModule, FileTranslationModule],
  controllers: [ProjectController],
  providers: [ProjectService],
})
export class ProjectModule { }
