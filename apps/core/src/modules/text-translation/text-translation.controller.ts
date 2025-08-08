import {
  Get,
  Post,
  Body,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { TextTranslationService } from './text-translation.service';
import { Auth } from 'libs/utils';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { TextTranslationDto } from './dto/text-translation.dto';
import { Response } from 'express';

@CoreControllers({
  path: 'text-translation',
  version: '1',
  tag: 'Text-translation',
})
export class TextTranslationController {
  constructor(
    private readonly textTranslationService: TextTranslationService,
  ) { }

  @Auth()
  @Post('translation')
  @HttpCode(HttpStatus.OK)
  translationText(@Body() body: TextTranslationDto) {
    return this.textTranslationService.translationText(body);
  }

  @Auth()
  @Get()
  @HttpCode(HttpStatus.OK)
  getListAll() {
    return this.textTranslationService.getListAll();
  }

  @Auth()
  @Get('history')
  @HttpCode(HttpStatus.OK)
  getListHistory() {
    return this.textTranslationService.getListHistory();
  }

  @Auth()
  @Delete('history')
  @HttpCode(HttpStatus.OK)
  deleteAllHistory() {
    return this.textTranslationService.deleteAllHistory();
  }

  @Auth()
  @Delete('history/:id')
  @HttpCode(HttpStatus.OK)
  deleteOneHistory(@Param('id') id: string) {
    return this.textTranslationService.deleteOneHistory(+id);
  }

  @Auth()
  @Post('export-docx')
  @HttpCode(HttpStatus.OK)
  exportDocx(@Body('text') text: string, @Res() res: Response) {
    return this.textTranslationService.exportDocx(text, res);
  }
}
