import { Body, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { ProjectService } from './services/project.service';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { Auth, AuthProject, AuthUser } from 'libs/utils';
import { TextTranslationDto } from '../text-translation/dto/text-translation.dto';
import { CreateFileTranslationDto } from '../file-translation/dto/create-file-translation.dto';
import { ProjectRolePermissionType } from 'libs/utils/enum';
import { MemberProjectDto } from './dto/member-project.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { getAllProjectDto } from './dto/get-all-project.dto';

@CoreControllers({
  path: 'project',
  version: '1',
  tag: 'Project'
})
export class ProjectController {
  constructor(private readonly projectService: ProjectService) { }

  @Auth()
  @Get()
  @HttpCode(HttpStatus.OK)
  findAll(@Query() query: getAllProjectDto) {
    return this.projectService.findAll(query);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.READ_PROJECT])
  @Get('detail-project/:id')
  @HttpCode(HttpStatus.OK)
  async getDetailProject(@Param('project_id') id: string) {
    return await this.projectService.getDetailProject(+id);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_TEXT])
  @Post('translation-text-in-project')
  translationTextInProject(@Body() body: TextTranslationDto,) {
    return this.projectService.translationTextInProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_TEXT])
  @Post('save-text-project')
  @HttpCode(HttpStatus.OK)
  saveTextProject(@Body() body: { req_id: string, project_id: number }) {
    return this.projectService.saveTextProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_FILE])
  @Post('translation-file-in-project')
  @HttpCode(HttpStatus.OK)
  translationFileInProject(@Body() body: { filename: string, ext: string }) {
    return this.projectService.translationFileInProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_FILE])
  @Post('save-file-project')
  @HttpCode(HttpStatus.OK)
  saveFileProject(@Body() body: CreateFileTranslationDto) {
    return this.projectService.saveFileProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.ADD_MEMBER])
  @Post('add-member-project')
  @HttpCode(HttpStatus.OK)
  addMemberProject(@Body() body: MemberProjectDto) {
    return this.projectService.addMemberProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.DELETE_MEMBER])
  @Post('remove-member-project')
  @HttpCode(HttpStatus.OK)
  removeMemberProject(@Body() body: MemberProjectDto) {
    return this.projectService.removeMemberProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.UPDATE_MEMBER])
  @Post('update-member-project')
  @HttpCode(HttpStatus.OK)
  updateMemberProject(@Body() body: MemberProjectDto) {
    return this.projectService.updateMemberProject(body);
  }

  @Auth()
  @Post()
  @HttpCode(HttpStatus.OK)
  createProject(@Body() body: CreateProjectDto) {
    return this.projectService.createProject(body);
  }
}
