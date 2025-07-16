import { Get, Param, UseGuards } from '@nestjs/common';
import { ProjectService } from './project.service';
import { CoreControllers } from 'libs/utils/decorators/controller-customer.decorator';
import { AuthGuard, AuthUser } from 'libs/utils';
import { UserDto } from '../users/dto/user.dto';

@CoreControllers({
  path: 'project',
  version: '1',
  tag: 'Project'
})
export class ProjectController {
  constructor(private readonly projectService: ProjectService) { }

  @UseGuards(AuthGuard())
  @Get()
  findAll(@AuthUser() user: UserDto) {
    return this.projectService.findAll(user.user_id);
  }

  @UseGuards(AuthGuard())
  @Get(':id')
  detailProject(@Param('id') project_id: string, @AuthUser() user: UserDto) {
    return this.projectService.detailProject(+project_id, user.user_id);
  }
}
