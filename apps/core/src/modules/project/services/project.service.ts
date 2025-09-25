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
import { ErrorCode, ItemMessage, Status_file, Status_text } from 'libs/utils/enum';
import { CreateProjectDto } from '../dto/create-project.dto';
import { getAllProjectDto } from '../dto/get-all-project.dto';
import { assignPaging, returnPaging } from 'libs/utils/helpers';
import { Prisma, User } from '@prisma/client';
import { UpdateProjectDto } from '../dto/update-project.dto';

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
      const q = pagingParams.search.trim();
      where.AND = [
        {
          OR: [
            { project_name: { contains: q, mode: 'insensitive' } },
          ],
        },
      ];
    }
    const projects = await this.prismaService.project.findMany({
      where,
      orderBy: orderObject,
      skip: pagingParams.skip,
      take: pagingParams.pageSize,
      include: {
        creator: {
          select: { user_id: true, name: true, email: true }
        },
        project_members: {
          where: { deleted_at: null },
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

    const totalItems = await this.prismaService.project.count({
      where,
    });

    const data = projects.map(project => {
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
    return returnPaging(data, totalItems, pagingParams);
  }


  async getDetailProject(id: number) {
    const project = await this.prismaService.project.findFirst({
      where: { project_id: id, deleted_at: null },
      include: {
        creator: {
          select: { user_id: true, name: true, email: true }
        },
        project_members: {
          where: {
            deleted_at: null
          },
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
    const user: User = ContextProvider.getAuthUser();
    const userId = user.user_id;
    let role = "";
    project?.project_members.forEach(member => {
      if (member.user.user_id == userId) {
        role = member.project_role.role_type;
      }
    });

    return {
      ...project,
      role
    };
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

  translationFileInProject(body: { project_id: number, filename: string, ext: string }) {
    const file = this.fileTranslationService.getPresignedUrl(body);
    return file;
  }

  saveFileProject(body: CreateFileTranslationDto) {
    const file = this.fileTranslationService.translateFromS3(body);
    return file;
  }

  async addMemberProject(body: MemberProjectDto) {
    const user = await this.prismaService.user.findFirst({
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

    const userDeletedBefore = await this.prismaService.projectMember.findFirst({
      where: {
        project_id: body.project_id,
        user_id: user.user_id,
        deleted_at: { not: null },
      }
    })
    if (userDeletedBefore) {
      const updatedMember = await this.prismaService.projectMember.update({
        where: {
          project_id_user_id: {
            project_id: body.project_id,
            user_id: user.user_id,
          }
        },
        data: {
          deleted_at: null,
          project_role_id: project_role.project_role_id,
        },
        select: {
          project_id: true,
          user: {
            select: {
              user_id: true,
              name: true,
              email: true,
            }
          },
          project_role: {
            select: {
              role_type: true,
            }
          }
        }
      })
      return updatedMember;
    }

    const member = await this.prismaService.projectMember.create({
      data: {
        project_id: body.project_id,
        user_id: user.user_id,
        project_role_id: project_role.project_role_id,
      },
      select: {
        project_id: true,
        user: {
          select: {
            user_id: true,
            name: true,
            email: true,
          }
        },
        project_role: {
          select: {
            role_type: true,
          }
        }
      }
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
    const user = await this.prismaService.user.findFirst({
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
    const user: User = ContextProvider.getAuthUser();
    const userId = user.user_id;
    const userName = user.name;
    const project = await this.prismaService.project.create({
      data: {
        project_name: body.project_name,
        description: body.description,
        status: body.status ?? 'ACTIVE',
        created_by: userId,
      },
    });

    const projectRoleOwner = await this.prismaService.projectRole.findFirst({
      where: {
        role_type: "OWNER"
      }
    });
    if (!projectRoleOwner) {
      throw new ApiException(
        "Role Owner of Project not exists",
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT
      )
    }

    await this.prismaService.projectMember.create({
      data: {
        project_id: project.project_id,
        user_id: userId,
        project_role_id: projectRoleOwner.project_role_id
      }
    })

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
        data: { project_id: project.project_id, status: Status_file.COMPLETED },
      });
    }

    if (body.text_request_ids?.length) {
      await this.prismaService.translationTextRequest.updateMany({
        where: { text_request_id: { in: body.text_request_ids } },
        data: { project_id: project.project_id, status: Status_text.COMPLETED },
      });
    }

    return {
      ...project,
      owner_name: userName,
      files_count: 0,
      members_count: 1,
      translated_files_count: 0,
      translated_text_cuont: 0,
      role: "OWNER",
    };
  }

  async deleteProject(projectId: number) {
    const existProject = await this.prismaService.project.findFirst({
      where: {
        project_id: projectId,
        deleted_at: null
      }
    });
    if (!existProject) {
      throw new ApiException(
        ItemMessage.NOT_FOUND,
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT
      )
    }
    try {
      const [_, deletedProject] = await this.prismaService.$transaction([
        this.prismaService.projectMember.updateMany({
          where: {
            project_id: projectId,
          },
          data: {
            deleted_at: new Date(),
          }
        }),
        this.prismaService.project.update({
          where: {
            project_id: projectId
          },
          data: {
            deleted_at: new Date()
          },
        }),
      ]);

      return deletedProject;
    } catch (error) {
      throw new ApiException(
        `${ItemMessage.FAIL_DELETE}: + ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
        ErrorCode.INVALID_INPUT
      )
    }
  }

  async updateProject(projectId: number, data: UpdateProjectDto) {
    const existProject = await this.prismaService.project.findFirst({
      where: {
        project_id: projectId,
        deleted_at: null
      }
    });
    if (!existProject) {
      throw new ApiException(
        ItemMessage.NOT_FOUND,
        HttpStatus.NOT_FOUND,
        ErrorCode.INVALID_INPUT
      )
    }
    try {
      const updatedProject = await this.prismaService.project.update({
        where: {
          project_id: projectId,
        },
        data: {
          project_name: data.project_name ?? existProject.project_name,
          description: data.description ?? existProject.description,
          status: data.status ?? existProject.status,
        },
      })
      return updatedProject;
    } catch (error) {
      throw new ApiException(
        `${ItemMessage.FAIL_UPDATE}: ${error.message}`,
        HttpStatus.BAD_REQUEST,
        ErrorCode.INVALID_INPUT
      )
    }
  }

  async getUsersNotInProject(projectId: number, search: string = "") {
    const s = search.trim();
    const where: Prisma.UserWhereInput = {
      deleted_at: null,
      NOT: {
        project_members: {
          some: {
            project_id: projectId,
            deleted_at: null,
          },
        },
      },
      ...(s
        ? {
          email: { contains: s, mode: Prisma.QueryMode.insensitive }
        }
        : {}),
    };
    return this.prismaService.user.findMany({
      where,
      select: { user_id: true, name: true, email: true },
      orderBy: { created_at: 'desc' },
    });
  }

  async getAllFileUploadedInProject(projectId: number) {
    const files = await this.prismaService.fileTranslationRequest.findMany({
      where: {
        project_id: projectId,
        deleted_at: null,
      },
      include: {
        results: {
          select: {
            translation_result_id: true,
            translation_request_id: true,
            segment_order: true,
            source_text: true,
            translated_text: true,
            is_edited: true,
            edited_by: true,
            deleted_at: true,
          }
        },
        source_lang: {
          select: {
            language_code: true,
          }
        },
        target_lang: {
          select: {
            language_code: true,
          }
        },
        creator: {
          select: {
            name: true,
          }
        }
      }
    })
    return files;
  }

  async getOneFileUploadedInProject(projectId: number, fileId: number) {
    // Nhằm kiểm tra file đấy phải trong project đó mới xóa được
    const existFile = await this.prismaService.fileTranslationRequest.findFirst({
      where: {
        project_id: projectId,
        translation_request_id: fileId,
      }
    });
    if (!existFile) {
      throw new ApiException(
        `File is not exist in this project`,
        HttpStatus.NOT_FOUND,
      )
    }

    try {
      const file = await this.prismaService.fileTranslationRequest.findFirst({
        where: {
          translation_request_id: fileId,
          deleted_at: null,
        },
        select: {
          translation_request_id: true,
          file_key: true,
          file_name: true,
          file_path: true,
          size: true,
          word_count: true,
          progress: true,
          status: true,
          source_lang: {
            select: {
              language_code: true,
            }
          },
          target_lang: {
            select: {
              language_code: true,
            }
          },
          dossier: {
            select: {
              dossier_name: true,
            }
          },
          aIModel: {
            select: {
              spec: {
                select: {
                  name_model: true,
                }
              }
            }
          },
          creator: {
            select: {
              name: true,
            }
          },
          results: {
            select: {
              translation_result_id: true,
              segment_order: true,
              source_text: true,
              translated_text: true,
              is_edited: true,
              edited_by: true,
            }
          },
          created_at: true,
        }
      })
      return file;
    } catch (error) {
      throw new ApiException(
        `File error: ${error.message}`,
        HttpStatus.NOT_FOUND,
      )
    }
  }

  async deleteOneFileInProject(projectId: number, fileId: number) {
    const existFile = await this.prismaService.fileTranslationRequest.findFirst({
      where: {
        project_id: projectId,
        translation_request_id: fileId,
      }
    });
    if (!existFile) {
      throw new ApiException(
        `File is not exist in this project`,
        HttpStatus.NOT_FOUND,
      )
    }

    try {
      const deleteFile = await this.prismaService.fileTranslationRequest.update({
        where: {
          translation_request_id: fileId,
          deleted_at: null,
        },
        data: {
          deleted_at: new Date(),
          results: {
            updateMany: {
              where: {
                translation_request_id: fileId,
              },
              data: {
                deleted_at: new Date(),
              }
            }
          }
        }
      })
      return deleteFile;
    } catch (error) {
      throw new ApiException(
        `${ItemMessage.FAIL_CREATE}: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
        ErrorCode.INVALID_INPUT,
      )
    }
  }

  async deleteAllFileInProject(projectId: number) {
    const existProject = await this.prismaService.project.findFirst({
      where: {
        project_id: projectId,
        deleted_at: null,
      }
    });
    if (!existProject) {
      throw new ApiException(
        `${ItemMessage.FAIL_DELETE}: project is not exist`,
        HttpStatus.NOT_FOUND,
      )
    }

    try {
      const deletedFiles = await this.prismaService.$transaction([
        this.prismaService.fileTranslationRequest.updateMany({
          where: { project_id: projectId, deleted_at: null },
          data: { deleted_at: new Date() },
        }),
        this.prismaService.fileTranslationResult.updateMany({
          where: { request: { project_id: projectId, deleted_at: null } },
          data: { deleted_at: new Date() },
        }),
      ])
      return deletedFiles;
    } catch (error) {
      throw new ApiException(
        `${ItemMessage.FAIL_DELETE}: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
        ErrorCode.INVALID_INPUT,
      )
    }
  }

  async getAllTextTranslateInProject(projectId: number) {
    const text = await this.prismaService.translationTextRequest.findMany({
      where: {
        project_id: projectId,
        deleted_at: null,
      },
      select: {
        text_request_id: true,
        user: {
          select: {
            name: true,
          }
        },
        source_lang: {
          select: {
            language_code: true,
          }
        },
        target_lang: {
          select: {
            language_code: true,
          }
        },
        dossier: {
          select: {
            dossier_id: true,
            dossier_name: true,
          }
        },
        ai_model: {
          select: {
            id: true,
            spec: {
              select: {
                name_model: true,
              }
            },
          }
        },
        source_text: true,
        translated_text: true,
        status: true,
        created_at: true,
      },
    })
    return text;
  }

  async deleteOneTextTranslatedInProject(projectId: number, textRequestId: number) {
    // Nhằm kiểm tra text đấy phải trong project đó mới xóa được
    const existText = await this.prismaService.translationTextRequest.findFirst({
      where: {
        project_id: projectId,
        text_request_id: textRequestId,
      }
    });
    if (!existText) {
      throw new ApiException(
        `${ItemMessage.FAIL_DELETE}: Text is not exist`,
        HttpStatus.NOT_FOUND,
      )
    }

    try {
      const deleteText = await this.prismaService.translationTextRequest.update({
        where: {
          text_request_id: textRequestId,
        },
        data: {
          deleted_at: new Date()
        }
      })
      return deleteText;
    } catch (error) {
      throw new ApiException(
        `${ItemMessage.FAIL_DELETE}: ${error.message}`,
        HttpStatus.NOT_FOUND,
      )
    }
  }

  async deleteAllTextTranslatedInProject(projectId: number) {
    try {
      return await this.prismaService.translationTextRequest.updateMany({
        where: {
          project_id: projectId,
        },
        data: {
          deleted_at: new Date(),
        }
      })
    } catch (error) {
      throw new ApiException(
        `${ItemMessage.FAIL_DELETE}: ${error.message}`,
        HttpStatus.NOT_FOUND,
      )
    }
  }
}
