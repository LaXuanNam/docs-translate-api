import { PartialType } from '@nestjs/mapped-types';
import { CreateTextTranslationDto } from './create-text-translation.dto';

export class UpdateTextTranslationDto extends PartialType(CreateTextTranslationDto) {}
