import { Controller, Get, Post, Body, Patch, Param, Delete, UseInterceptors, UploadedFile, UseGuards } from '@nestjs/common';
import { FileTranslationService } from './file-translation.service';
import { CreateFileTranslationDto } from './dto/create-file-translation.dto';
import { UpdateFileTranslationDto } from './dto/update-file-translation.dto';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { Auth, AuthGuard, AuthUser } from 'libs/utils';
import { UserDto } from '../users/dto/user.dto';
import { EditFileTranslateDto } from './dto/edit-file-translation.dto';

@CoreControllers({
  path: 'file-translation',
  version: '1',
  tag: 'File-translation'
})
export class FileTranslationController {
  constructor(private readonly fileTranslationService: FileTranslationService) { }

  @Post('presigned-url')
  @Auth()
  async getPresignedUrl(@Body() body: { filename: string; ext: string }) {
    return this.fileTranslationService.getPresignedUrl(body);
  }

  @Post('translate-s3')
  @Auth()
  async translateFileFromS3(@Body() body: CreateFileTranslationDto) {
    return this.fileTranslationService.translateFromS3(body);
  }

  @Auth()
  @Get()
  getListAll() {
    return this.fileTranslationService.getListAll();
  }

  @Auth()
  @Get('all-file-upload')
  getAllFileUpload() {
    return this.fileTranslationService.getAllFileUpload();
  }

  @Auth()
  @Patch('edit-translation')
  editTranslation(@Body() body: EditFileTranslateDto,) {
    return this.fileTranslationService.editTranslation(body);
  }

  @Get('show-file/:id')
  showFile(@Param('id') id: string) {
    return this.fileTranslationService.showFile(+id);
  }

  @Delete('delete-file/:id')
  deleteFile(@Param('id') id: string) {
    return this.fileTranslationService.deleteFile(+id);
  }
}
