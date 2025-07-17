import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { TextTranslationService } from './text-translation.service';
import { CreateTextTranslationDto } from './dto/create-text-translation.dto';
import { UpdateTextTranslationDto } from './dto/update-text-translation.dto';
import { Auth, AuthGuard, AuthUser } from 'libs/utils';
import { Request } from 'express';
import { UserDto } from '../users/dto/user.dto';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';

@CoreControllers({
  path: 'text-translation',
  version: '1',
  tag: 'Text-translation',
})
export class TextTranslationController {
  constructor(private readonly textTranslationService: TextTranslationService) { }

  @Auth()
  @Post('translation')
  translationText(@Body() body: {
    req_id: string,
    text: string,
    source_lang_id: number,
    target_lang_id: number,
    dossier_id: number,
    ai_module_id: number,
    prompt_text: string
  }) {
    return this.textTranslationService.translationText(body);
  }

  @Auth()
  @Get()
  getListAll() {
    return this.textTranslationService.getListAll();
  }

  @Auth()
  @Get('history')
  getListHistory() {
    return this.textTranslationService.getListHistory();
  }

  @Auth()
  @Delete('history')
  deleteAllHistory() {
    return this.textTranslationService.deleteAllHistory();
  }

  @UseGuards(AuthGuard())
  @Delete('history/:id')
  deleteOneHistory(@Param('id') id: string) {
    return this.textTranslationService.deleteOneHistory(+id);
  }
}
