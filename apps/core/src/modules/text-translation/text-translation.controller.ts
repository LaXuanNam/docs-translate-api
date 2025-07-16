import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { TextTranslationService } from './text-translation.service';
import { CreateTextTranslationDto } from './dto/create-text-translation.dto';
import { UpdateTextTranslationDto } from './dto/update-text-translation.dto';
import { AuthGuard, AuthUser } from 'libs/utils';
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

  @UseGuards(AuthGuard())
  @Post('translation')
  translationText(@Body() body: {
    req_id: string,
    text: string,
    source_lang_id: number,
    target_lang_id: number,
    dossier_id: number,
    ai_module_id: number,
    prompt_text: string
  }, @AuthUser() user: UserDto) {
    return this.textTranslationService.translationText(body, user.user_id);
  }

  @UseGuards(AuthGuard())
  @Get()
  getListAll(@AuthUser() user: UserDto) {
    return this.textTranslationService.getListAll(user.user_id);
  }

  @UseGuards(AuthGuard())
  @Get('history')
  getListHistory(@AuthUser() user: UserDto) {
    return this.textTranslationService.getListHistory(user.user_id);
  }

  @UseGuards(AuthGuard())
  @Delete('history')
  deleteAllHistory(@AuthUser() user: UserDto) {
    return this.textTranslationService.deleteAllHistory(user.user_id);
  }

  @UseGuards(AuthGuard())
  @Delete('history/:id')
  deleteOneHistory(@Param('id') id: string) {
    return this.textTranslationService.deleteOneHistory(+id);
  }
}
