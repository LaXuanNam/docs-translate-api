import { Controller, Get, Post, Body, Patch, Param, Delete, UseInterceptors, UploadedFile, UseGuards } from '@nestjs/common';
import { FileTranslationService } from './file-translation.service';
import { CreateFileTranslationDto } from './dto/create-file-translation.dto';
import { UpdateFileTranslationDto } from './dto/update-file-translation.dto';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard, AuthUser } from 'libs/utils';
import { UserDto } from '../users/dto/user.dto';

@CoreControllers({
  path: 'file-translation',
  version: '1',
  tag: 'File-translation'
})
export class FileTranslationController {
  constructor(private readonly fileTranslationService: FileTranslationService) { }

  @Post('presigned-url')
  @UseGuards(AuthGuard())
  async getPresignedUrl(@Body() body: { filename: string; ext: string; size: number }, @AuthUser() user: UserDto) {
    return this.fileTranslationService.getPresignedUrl(body, user.user_id);
  }

  @Post('translate-s3')
  @UseGuards(AuthGuard())
  async translateFileFromS3(
    @Body() body: CreateFileTranslationDto,
    @AuthUser() user: UserDto,
  ) {
    return this.fileTranslationService.translateFromS3(body, user.user_id);
  }
}
