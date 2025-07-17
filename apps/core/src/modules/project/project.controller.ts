import { Get, Param, Post, UseGuards } from '@nestjs/common';
import { ProjectService } from './project.service';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { Auth, AuthUser } from 'libs/utils';
import { UserDto } from '../users/dto/user.dto';

@CoreControllers({
  path: 'project',
  version: '1',
  tag: 'Project'
})
export class ProjectController {
  constructor(private readonly projectService: ProjectService) { }

  @Get()
  @Auth()
  findAll() {
    return this.projectService.findAll();
  }

  @Auth()
  @Post(':id')
  translationTextInProject(@Param('id') project_id: string) {
    return this.projectService.translationTextInProject(+project_id);
  }
}
