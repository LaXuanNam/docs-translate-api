import { Module } from '@nestjs/common';
import { ProjectService } from './project.service';
import { ProjectController } from './project.controller';
import { TextTranslationModule } from '../text-translation/text-translation.module';

@Module({
  imports: [TextTranslationModule],
  controllers: [ProjectController],
  providers: [ProjectService],
})
export class ProjectModule { }
