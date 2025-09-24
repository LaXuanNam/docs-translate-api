import { Body, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ProjectService } from './services/project.service';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { Auth, AuthProject, AuthUser } from 'libs/utils';
import { TextTranslationDto } from '../text-translation/dto/text-translation.dto';
import { CreateFileTranslationDto } from '../file-translation/dto/create-file-translation.dto';
import { ProjectRolePermissionType } from 'libs/utils/enum';
import { MemberProjectDto } from './dto/member-project.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { getAllProjectDto } from './dto/get-all-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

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
  @Get('detail-project/:project_id')
  @HttpCode(HttpStatus.OK)
  async getDetailProject(@Param('project_id') projectId: string) {
    return await this.projectService.getDetailProject(+projectId);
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
  translationFileInProject(@Body() body: { project_id: number, filename: string, ext: string }) {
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

  @Auth()
  @AuthProject([ProjectRolePermissionType.UPDATE_PROJECT])
  @Patch(":project_id")
  @HttpCode(HttpStatus.OK)
  updateProject(
    @Param("project_id", ParseIntPipe) projectId: number,
    @Body() body: UpdateProjectDto
  ) {
    return this.projectService.updateProject(projectId, body);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.DELETE_PROJECT])
  @Delete(":project_id")
  @HttpCode(HttpStatus.OK)
  deleteProject(@Param("project_id", ParseIntPipe) projectId: number) {
    return this.projectService.deleteProject(projectId);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.ADD_MEMBER, ProjectRolePermissionType.UPDATE_PROJECT])
  @Get("user-not-in-project/:project_id")
  @HttpCode(HttpStatus.OK)
  getUsersNotInProject(
    @Param("project_id", ParseIntPipe) projectId: number,
    @Query("search") search: string,
  ) {
    return this.projectService.getUsersNotInProject(projectId, search);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_FILE])
  @Get("files/:project_id")
  @HttpCode(HttpStatus.OK)
  getAllFileUploadedInProject(
    @Param("project_id", ParseIntPipe) projectId: number,
  ) {
    return this.projectService.getAllFileUploadedInProject(projectId);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_FILE])
  @Get("files/:project_id/:file_id")
  @HttpCode(HttpStatus.OK)
  getOneFileUploadedInProject(
    @Param("project_id", ParseIntPipe) projectId: number,
    @Param("file_id", ParseIntPipe) fileId: number,
  ) {
    return this.projectService.getOneFileUploadedInProject(projectId, fileId);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_FILE])
  @Delete("files/:project_id/:file_id")
  @HttpCode(HttpStatus.OK)
  deleteOneFileUploadedInProject(
    @Param("project_id", ParseIntPipe) projectId: number,
    @Param("file_id", ParseIntPipe) fileId: number,
  ) {
    return this.projectService.deleteOneFileInProject(projectId, fileId);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_FILE])
  @Delete("files/:project_id")
  @HttpCode(HttpStatus.OK)
  deleteAllFileUploadedInProject(
    @Param("project_id", ParseIntPipe) projectId: number,
  ) {
    return this.projectService.deleteAllFileInProject(projectId);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_TEXT])
  @Get("text/:project_id")
  @HttpCode(HttpStatus.OK)
  getAllTextTranslateInProject(
    @Param("project_id", ParseIntPipe) projectId: number,
  ) {
    return this.projectService.getAllTextTranslateInProject(projectId);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_TEXT])
  @Delete("text/:project_id/:text_id")
  @HttpCode(HttpStatus.OK)
  deleteOneTextTranslateInProject(
    @Param("project_id", ParseIntPipe) projectId: number,
    @Param("text_id", ParseIntPipe) textId: number,
  ) {
    return this.projectService.deleteOneTextTranslatedInProject(projectId, textId);
  }

  @Auth()
  @AuthProject([ProjectRolePermissionType.TRANSLATIONS_TEXT])
  @Delete("text/:project_id")
  @HttpCode(HttpStatus.OK)
  deleteAllTextTranslateInProject(
    @Param("project_id", ParseIntPipe) projectId: number,
  ) {
    return this.projectService.deleteAllTextTranslatedInProject(projectId);
  }
}
