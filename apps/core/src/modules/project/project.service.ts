import { Injectable } from '@nestjs/common';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { TextTranslationService } from '../text-translation/text-translation.service';
import { UserDto } from '../users/dto/user.dto';

@Injectable()
export class ProjectService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly textTranslationService: TextTranslationService
  ) { }

  async findAll() {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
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
        },
        translation_text_requests: {
          where: {
            deleted_at: null
          }
        }
      }
    })

    return projects.map(project => {
      const filesCount = project.file_translation_requests.length;
      const translatedFilesCount = project.file_translation_requests.length;
      const translatedTextCuont = project.translation_text_requests.length;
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
        translated_files_count: translatedFilesCount,
        translated_text_cuont: translatedTextCuont,
        owner_name: ownerName,
        updated_at: project.updated_at
      }
    });
  }

  translationTextInProject(project_id: number) {
    const user = ContextProvider.getAuthUser<UserDto>();
    return user;
  }
}
