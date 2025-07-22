import { Body, Get, Param, Post } from '@nestjs/common';
import { ProjectService } from './services/project.service';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { Auth, AuthProject, AuthUser } from 'libs/utils';
import { TextTranslationDto } from '../text-translation/dto/text-translation.dto';
import { CreateFileTranslationDto } from '../file-translation/dto/create-file-translation.dto';
import { ProjectRolePermissionType } from 'libs/utils/enum';
import { MemberProjectDto } from './dto/member-project.dto';
import { CreateProjectDto } from './dto/create-project.dto';

@CoreControllers({
  path: 'project',
  version: '1',
  tag: 'Project'
})
export class ProjectController {
  constructor(private readonly projectService: ProjectService) { }

  @Auth()
  @Get()
  findAll() {
    return this.projectService.findAll();
  }

  @Auth()
  @AuthProject()
  @Get('detail-project/:id')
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
  saveTextProject(@Body() body: { req_id: string, project_id: number }) {
    return this.projectService.saveTextProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRAMSLATIONS_FILE])
  @Post('translation-file-in-project')
  translationFileInProject(@Body() body: { filename: string, ext: string }) {
    return this.projectService.translationFileInProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRAMSLATIONS_FILE])
  @Post('save-file-project')
  saveFileProject(@Body() body: CreateFileTranslationDto) {
    return this.projectService.saveFileProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.CREATE_MEMBER])
  @Post('add-member-project')
  addMemberProject(@Body() body: MemberProjectDto) {
    return this.projectService.addMemberProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.DELETE_MEMBER])
  @Post('remove-member-project')
  removeMemberProject(@Body() body: MemberProjectDto) {
    return this.projectService.removeMemberProject(body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.UPDATE_MEMBER])
  @Post('update-member-project')
  updateMemberProject(@Body() body: MemberProjectDto) {
    return this.projectService.updateMemberProject(body);
  }

  @Auth()
  @Post()
  createProject(@Body() body: CreateProjectDto) {
    return this.projectService.createProject(body);
  }
}
