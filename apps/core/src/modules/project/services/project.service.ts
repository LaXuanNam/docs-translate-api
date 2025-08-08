import { HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { UserDto } from '../../users/dto/user.dto';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { TextTranslationService } from '../../text-translation/text-translation.service';
import { TextTranslationDto } from '../../text-translation/dto/text-translation.dto';
import { CreateFileTranslationDto } from '../../file-translation/dto/create-file-translation.dto';
import { FileTranslationService } from '../../file-translation/file-translation.service';
import { MemberProjectDto } from '../dto/member-project.dto';
import { ApiException } from 'libs/utils/exception';
import { ErrorCode, Status_file, Status_text } from 'libs/utils/enum';
import { CreateProjectDto } from '../dto/create-project.dto';
import { getAllProjectDto } from '../dto/get-all-project.dto';
import { assignPaging } from 'libs/utils/helpers';

@Injectable()
export class ProjectService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly textTranslationService: TextTranslationService,
    private readonly fileTranslationService: FileTranslationService,
  ) { }

  async findAll(query: getAllProjectDto) {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    const pagingParams = assignPaging(query);
    const orderObject = {
      [pagingParams.sortKey || 'project_id']: pagingParams.sortOrder || 'asc',
    };

    const where: any = {
      deleted_at: null,
      OR: [
        { created_by: user_id },
        { project_members: { some: { user_id } } },
      ],
    };

    if (pagingParams.search) {
      where.AND = [
        {
          OR: [
            { project_name: { contains: pagingParams.search } },
          ],
        },
      ];
    }
    const projects = await this.prismaService.project.findMany({
      where,
      orderBy: orderObject,
      skip: pagingParams.skip,
      take: pagingParams.take,
      include: {
        creator: {
          select: { user_id: true, name: true, email: true }
        },
        project_members: {
          select: { user_id: true, project_role: { select: { role_type: true } } }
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
      const role = userMember ? userMember.project_role.role_type : '';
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


  async getDetailProject(id: number) {
    return await this.prismaService.project.findUnique({
      where: { project_id: id, deleted_at: null },
      include: {
        creator: {
          select: { user_id: true, name: true, email: true }
        },
        project_members: {
          select: {
            user: { select: { user_id: true, name: true, email: true } },
            project_role: { select: { role_type: true } }
          }
        },
        file_translation_requests: {
          where: {
            deleted_at: null
          },
          include: {
            results: {
              where: { deleted_at: null },
            }
          }
        },
        translation_text_requests: {
          where: {
            deleted_at: null
          }
        }
      }
    });
  }

  async translationTextInProject(body: TextTranslationDto) {
    const textTranslation = this.textTranslationService.translationText(body);
    return textTranslation;
  }

  async saveTextProject(body: { req_id: string, project_id: number }) {
    const textTranslation = await this.prismaService.translationTextRequest.update({
      where: {
        req_id: body.req_id,
      },
      data: {
        project_id: body.project_id,
      }
    })
    return textTranslation;
  }

  translationFileInProject(body: { filename: string, ext: string }) {
    const file = this.fileTranslationService.getPresignedUrl(body);
    return file;
  }

  saveFileProject(body: CreateFileTranslationDto) {
    const file = this.fileTranslationService.translateFromS3(body);
    return file;
  }

  async addMemberProject(body: MemberProjectDto) {
    const user = await this.prismaService.user.findUnique({
      where: { email: body.email, deleted_at: null },
    })
    if (!user) {
      throw new ApiException('User not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
    }

    const project_role = await this.prismaService.projectRole.findFirst({
      where: { role_type: body.role },
    })
    if (!project_role) {
      throw new ApiException('project_role not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
    }

    const member = await this.prismaService.projectMember.create({
      data: {
        project_id: body.project_id,
        user_id: user.user_id,
        project_role_id: project_role.project_role_id,
      },
    });
    return member;
  }

  async removeMemberProject(body: MemberProjectDto) {
    const user = await this.prismaService.user.findUnique({
      where: { email: body.email, deleted_at: null },
    })
    if (!user) {
      throw new ApiException('User not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
    }

    return await this.prismaService.projectMember.update({
      where: {
        project_id_user_id: {
          project_id: body.project_id,
          user_id: user.user_id,
        }
      },
      data: {
        deleted_at: new Date(),
      }
    });
  }

  async updateMemberProject(body: MemberProjectDto) {
    const user = await this.prismaService.user.findUnique({
      where: { email: body.email, deleted_at: null },
    })
    if (!user) {
      throw new ApiException('User not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
    }

    const project_role = await this.prismaService.projectRole.findFirst({
      where: { role_type: body.role },
    })
    if (!project_role) {
      throw new ApiException('project_role not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
    }

    const member = await this.prismaService.projectMember.update({
      where: {
        project_id_user_id: {
          project_id: body.project_id,
          user_id: user.user_id,
        }
      },
      data: {
        project_role_id: project_role.project_role_id,
      }
    });
    return member;
  }

  async createProject(body: CreateProjectDto) {
    const project = await this.prismaService.project.create({
      data: {
        project_name: body.project_name,
        description: body.description,
        status: body.status ?? 'ACTIVE',
        created_by: body.created_by,
      },
    });

    if (body.member_ids?.length) {
      for (const member of body.member_ids) {
        let user = await this.prismaService.user.findUnique({
          where: { email: member.email },
        });
        if (!user) {
          throw new ApiException('User not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
        }

        const projectRole = await this.prismaService.projectRole.findFirst({
          where: { role_type: member.role },
        });
        if (!projectRole) {
          throw new ApiException('project_role not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
        }

        await this.prismaService.projectMember.create({
          data: {
            project_id: project.project_id,
            user_id: user.user_id,
            project_role_id: projectRole.project_role_id,
          },
        });
      }
    }

    if (body.file_request_ids?.length) {
      await this.prismaService.fileTranslationRequest.updateMany({
        where: { translation_request_id: { in: body.file_request_ids } },
        data: { project_id: project.project_id, status: Status_file.COMPLETED, expiresAt: null },
      });
    }

    if (body.text_request_ids?.length) {
      await this.prismaService.translationTextRequest.updateMany({
        where: { text_request_id: { in: body.text_request_ids } },
        data: { project_id: project.project_id, status: Status_text.COMPLETED, expiresAt: null },
      });
    }

    return project;
  }
}
