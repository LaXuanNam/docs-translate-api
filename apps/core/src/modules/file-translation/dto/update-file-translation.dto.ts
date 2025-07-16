import { PartialType } from '@nestjs/mapped-types';
import { CreateFileTranslationDto } from './create-file-translation.dto';

export class UpdateFileTranslationDto extends PartialType(CreateFileTranslationDto) {}
