import { Injectable } from '@nestjs/common';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { UserDto } from '../users/dto/user.dto';

@Injectable()
export class ProjectService {
  constructor(
    private readonly prismaService: PrismaService
  ) { }

  async findAll(user_id: number) {
    const projects = await this.prismaService.project.findMany({
      where: {
        deleted_at: null,
        project_members: {
          some: {
            user_id: user_id
          }
        }
      },
      include: {
        creator: {
          select: { user_id: true, name: true, email: true }
        },
        project_members: {
          select: { user_id: true, project_role: { select: { role_name: true } } }
        },
        file_translation_requests: {
          where: {
            deleted_at: null
          },
          select: {
            translation_request_id: true,
            results: {
              select: { translation_result_id: true }
            }
          }
        },
      }
    })

    return projects.map(project => {
      const filesCount = project.file_translation_requests.length;
      const translatedFilesCount = project.file_translation_requests.reduce((sum, f) => sum + f.results.length, 0);
      const membersCount = project.project_members.length;
      const userMember = project.project_members.find(m => m.user_id === user_id);
      const role = userMember ? userMember.project_role.role_name : 'Người xem';
      const ownerName = project.creator.name;

      return {
        project_id: project.project_id,
        project_name: project.project_name,
        description: project.description,
        status: project.status,
        role: role,
        files_count: filesCount,
        members_count: membersCount,
        translations_count: translatedFilesCount,
        owner_name: ownerName,
        updated_at: project.updated_at
      }
    });
  }

  detailProject(project_id: number, user_id: number) {
    console.log(user_id);
    return user_id;
  }
}
