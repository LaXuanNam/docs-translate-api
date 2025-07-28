import { HttpStatus, Injectable } from '@nestjs/common';
import { UserDto } from '../users/dto/user.dto';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { CreateDossierDto } from './dto/create-dossier.dto';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { ErrorCode, Field_directory, FIELD_DIRECTORY_LABELS, Formality, FORMALITY_LABELS, Status, Tone, TONE_LABELS } from 'libs/utils/enum';
import { UpdateDossierDto } from './dto/update-dossier.dto';
import { ApiException } from 'libs/utils/exception';
import { AddResourceDto } from './dto/add-resource.dto';
import { AddMemberDossierDto } from './dto/add-member-dossier.dto';
import { UserGlossaryService } from '../user-glossary/user-glossary.service';
import { TranslationMemoryService } from '../translation-memory/translation-memory.service';
import { getAllDossierDto } from './dto/get-all-dossier.dto';
import { assignPaging } from 'libs/utils/helpers';

@Injectable()
export class DossierService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly userGlossaryService: UserGlossaryService,
    private readonly translationMemoryService: TranslationMemoryService
  ) { }

  async listDossierAll(query: getAllDossierDto) {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;

    const pagingParams = assignPaging(query);
    const orderObject = {
      [pagingParams.sortKey || 'dossier_id']: pagingParams.sortOrder || 'asc',
    };

    const where: any = {
      deleted_at: null,
      OR: [
        { created_by: user_id },
        {
          DossierMember: {
            some: { user_id }
          }
        }
      ],
    };

    if (pagingParams.search) {
      where.AND = [
        {
          OR: [
            { dossier_name: { contains: pagingParams.search } },
          ]
        }
      ];
    }
    const dossiers = await this.prismaService.dossier.findMany({
      where: where,
      orderBy: orderObject,
      skip: pagingParams.skip,
      take: pagingParams.take,
      select: {
        dossier_id: true,
        dossier_name: true,
        description: true,
        field: true,
        source_lang: { select: { language_code: true } },
        target_lang: { select: { language_code: true } },
        dossier_glossaries: {
          where: { deleted_at: null },
          select: { id: true }
        },
        dossier_tms: {
          where: { deleted_at: null },
          select: { id: true }
        },
        translationTextRequest: { select: { text_request_id: true } },
        fileTranslationRequest: { select: { translation_request_id: true } },
        updated_at: true,
        isDefault: true,
        created_by: true,
        DossierMember: {
          where: {
            user: { status: Status.ACTIVE },
            deleted_at: null
          },
          select: {
            dossier_member_id: true,
            dossier_role: {
              select: { role_type: true, }
            }
          }
        }
      }
    });

    const data = dossiers.map(item => {
      const roleCount = { VIEWER: 0, EDITOR: 0, OWNER: 0 };
      item.DossierMember.forEach(m => {
        const role = m.dossier_role?.role_type;
        if (role && roleCount[role] !== undefined) {
          roleCount[role]++;
        }
      });
      const myRole = item.DossierMember.find(m => m.dossier_member_id && m.dossier_role)?.dossier_role?.role_type || null;

      return {
        dossier_id: item.dossier_id,
        dossier_name: item.dossier_name,
        description: item.description,
        field: item.field,
        sourceLang: item.source_lang?.language_code,
        targetLang: item.target_lang?.language_code,
        glossaryCount: item.dossier_glossaries.length,
        tmCount: item.dossier_tms.length,
        usageCount: (item.translationTextRequest?.length || 0) + (item.fileTranslationRequest?.length || 0),
        updatedAt: item.updated_at,
        isDefault: item.isDefault,
        createdBy: item.created_by,
        role: myRole,
        count_view: roleCount.VIEWER,
        count_edit: roleCount.EDITOR,
        count_manage: roleCount.OWNER,
      };
    });

    return data;
  }

  async createDossier(body: CreateDossierDto) {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;

    const dossier = await this.prismaService.dossier.create({
      data: {
        dossier_name: body.dossier_name,
        description: body.description,
        field: body.field,
        source_lang_id: body.source_lang_id,
        target_lang_id: body.target_lang_id,
        tone: body.tone,
        formality: body.formality,
        custom_instructions: body.custom_instructions,
        isDefault: !!body.isDefault,
        created_by: user_id,
      },
    });

    if (body.glossary_ids && body.glossary_ids.length > 0) {
      await this.prismaService.dossierGlossary.createMany({
        data: body.glossary_ids.map(id => ({
          dossier_id: dossier.dossier_id,
          glossary_id: id,
        })),
      });
    }

    if (body.tm_ids && body.tm_ids.length > 0) {
      await this.prismaService.dossierTM.createMany({
        data: body.tm_ids.map(id => ({
          dossier_id: dossier.dossier_id,
          tm_id: id,
        })),
      });
    }

    const roles = await this.prismaService.dossierRole.findMany();
    const roleMap = Object.fromEntries(roles.map(r => [r.role_type, r.dossier_role_id]));
    const userIdsAdded = new Set<number>();
    const membersData: any[] = [
      { user_id: user_id, dossier_role_id: roleMap['OWNER'] }
    ];
    userIdsAdded.add(user_id);

    if (Array.isArray(body.members)) {
      for (const member of body.members) {
        if (!userIdsAdded.has(member.user_id)) {
          membersData.push({
            user_id: member.user_id,
            dossier_role_id: member.dossier_role_id,
          });
          userIdsAdded.add(member.user_id);
        }
      }
    }

    const uniqueMembers = membersData.map(m => ({
      user_id: m.user_id,
      dossier_role_id: m.dossier_role_id,
      dossier_id: dossier.dossier_id,
    }));

    await this.prismaService.dossierMember.createMany({
      data: uniqueMembers,
      skipDuplicates: true,
    });

    return dossier;
  }

  async getDossierOptions() {
    const toneOptions = Object.values(Tone).map(value => ({ value, lable: TONE_LABELS[value] }));
    const formalityOptions = Object.values(Formality).map(value => ({ value, lable: FORMALITY_LABELS[value] }));
    const fieldOptions = Object.values(Field_directory).map(value => ({ value, lable: FIELD_DIRECTORY_LABELS[value] }));
    const LanguageCode = await this.prismaService.language.findMany();

    const userGlossaryRaw = await this.prismaService.userGlossary.findMany({
      where: {
        deleted_at: null,
      },
      select: {
        glossary_id: true,
        glossary_name: true,
        description: true,
        category: true,
        user_glossaries_entries: {
          select: { entry_id: true }
        }
      }
    })
    const userGlossary = userGlossaryRaw.map(g => ({
      ...g,
      entriesCount: g.user_glossaries_entries.length
    }));

    const translationMemoryRaw = await this.prismaService.translationMemory.findMany({
      where: {
        deleted_at: null,
      },
      select: {
        tm_id: true,
        tm_name: true,
        description: true,
        source_lang: {
          select: {
            language_id: true,
            language_code: true
          }
        },
        target_lang: {
          select: {
            language_id: true,
            language_code: true
          }
        },
        entries: {
          select: { entry_id: true }
        }
      },
    })
    const translationMemory = translationMemoryRaw.map(tm => ({
      ...tm,
      entriesCount: tm.entries.length
    }));

    const users = await this.prismaService.user.findMany({
      where: {
        status: Status.ACTIVE,
        deleted_at: null
      },
      select: {
        user_id: true,
        name: true,
        email: true,
      }
    });

    return {
      toneOptions,
      formalityOptions,
      fieldOptions,
      LanguageCode,
      userGlossary,
      translationMemory,
      users
    };
  }

  async getDossierDetail(dossier_id: number) {
    return await this.prismaService.dossier.findUnique({
      where: {
        dossier_id: dossier_id,
        deleted_at: null
      },
      select: {
        dossier_id: true,
        dossier_name: true,
        description: true,
        field: true,
        source_lang: { select: { language_code: true } },
        target_lang: { select: { language_code: true } },
        tone: true,
        formality: true,
        translationTextRequest: { select: { text_request_id: true } },
        fileTranslationRequest: { select: { translation_request_id: true } },
        custom_instructions: true,
        dossier_glossaries: {
          where: { deleted_at: null },
          select: {
            glossary: {
              select: {
                glossary_id: true,
                glossary_name: true,
                category: true,
                _count: { select: { user_glossaries_entries: true } }
              }
            }
          }
        },
        dossier_tms: {
          where: { deleted_at: null },
          select: {
            translation_memory: {
              select: {
                tm_id: true,
                tm_name: true,
                source_lang: { select: { language_code: true } },
                target_lang: { select: { language_code: true } },
                _count: { select: { entries: true } }
              }
            }
          }
        },
        created_by: true,
        DossierMember: {
          where: {
            user: { status: Status.ACTIVE },
            deleted_at: null
          },
          select: {
            dossier_member_id: true,
            dossier_role: {
              select: { role_type: true, }
            },
            user: {
              select: { user_id: true, name: true, email: true, }
            }
          }
        }
      }
    })
  }

  async updateDossier(body: UpdateDossierDto, id: number) {
    await this.prismaService.dossier.update({
      where: { dossier_id: id, deleted_at: null },
      data: {
        dossier_name: body.dossier_name,
        description: body.description,
        field: body.field,
        source_lang_id: body.source_lang_id,
        target_lang_id: body.target_lang_id,
        tone: body.tone,
        formality: body.formality,
        custom_instructions: body.custom_instructions,
        isDefault: !!body.isDefault,
        updated_at: new Date(),
      },
    });

    if (body.glossary_ids) {
      await this.updateGlossaryLinks(id, body.glossary_ids);
    }

    if (body.tm_ids) {
      await this.updateTmLinks(id, body.tm_ids);
    }

    if (body.members) {
      await this.updateDossierMembers(id, body.members);
    }

    return { success: true };
  }

  private async updateGlossaryLinks(dossier_id: number, glossary_ids: number[]) {
    const oldGlossaries = await this.prismaService.dossierGlossary.findMany({
      where: { dossier_id }
    });
    if (!oldGlossaries) {
      throw new ApiException('Glossary in dossier not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
    };

    const toRestore = oldGlossaries.filter(g => g.deleted_at && glossary_ids.includes(g.glossary_id));
    const toSoftDelete = oldGlossaries.filter(g => !g.deleted_at && !glossary_ids.includes(g.glossary_id));
    const existedIds = oldGlossaries.map(g => g.glossary_id);
    const toAdd = glossary_ids.filter(id => !existedIds.includes(id));

    for (const g of toRestore) {
      await this.prismaService.dossierGlossary.update({
        where: { id: g.id },
        data: { deleted_at: null }
      });
    }

    for (const g of toSoftDelete) {
      await this.prismaService.dossierGlossary.update({
        where: { id: g.id },
        data: { deleted_at: new Date() }
      });
    }

    if (toAdd.length > 0) {
      await this.prismaService.dossierGlossary.createMany({
        data: toAdd.map(glossary_id => ({
          dossier_id,
          glossary_id
        })),
        skipDuplicates: true,
      });
    }
  }

  private async updateTmLinks(dossier_id: number, tm_ids: number[]) {
    const oldTms = await this.prismaService.dossierTM.findMany({
      where: { dossier_id }
    });
    if (!oldTms) {
      throw new ApiException('Translation memory in dossier not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
    };

    const toRestore = oldTms.filter(g => g.deleted_at && tm_ids.includes(g.tm_id));
    const toSoftDelete = oldTms.filter(g => !g.deleted_at && !tm_ids.includes(g.tm_id));
    const existedIds = oldTms.map(g => g.tm_id);
    const toAdd = tm_ids.filter(id => !existedIds.includes(id));

    for (const g of toRestore) {
      await this.prismaService.dossierTM.update({
        where: { id: g.id },
        data: { deleted_at: null }
      });
    }

    for (const g of toSoftDelete) {
      await this.prismaService.dossierTM.update({
        where: { id: g.id },
        data: { deleted_at: new Date() }
      });
    }

    if (toAdd.length > 0) {
      await this.prismaService.dossierTM.createMany({
        data: toAdd.map(tm_id => ({
          dossier_id,
          tm_id
        })),
        skipDuplicates: true,
      });
    }
  }

  private async updateDossierMembers(dossier_id: number, members?: { user_id: number, dossier_role_id: number }[]) {
    const dossier = await this.prismaService.dossier.findUnique({
      where: { dossier_id },
      select: { created_by: true }
    });
    if (!dossier) {
      throw new ApiException('dossier not found', HttpStatus.NOT_FOUND, ErrorCode.INVALID_INPUT);
    };
    const creatorId = dossier.created_by;

    const oldMembers = await this.prismaService.dossierMember.findMany({
      where: { dossier_id }
    });

    const roles = await this.prismaService.dossierRole.findMany();
    const roleMap = Object.fromEntries(roles.map(r => [r.role_type, r.dossier_role_id]));

    const membersData: any[] = [
      { user_id: creatorId, dossier_role_id: roleMap['OWNER'] }
    ];
    const userIdsAdded = new Set<number>([creatorId]);

    if (Array.isArray(members)) {
      for (const member of members) {
        if (!userIdsAdded.has(member.user_id)) {
          membersData.push({
            user_id: member.user_id,
            dossier_role_id: member.dossier_role_id,
          });
          userIdsAdded.add(member.user_id);
        }
      }
    }

    const oldMemberMap = new Map<number, typeof oldMembers[0]>();
    for (const m of oldMembers) {
      oldMemberMap.set(m.user_id, m);
    }

    for (const m of membersData) {
      const existed = oldMemberMap.get(m.user_id);
      if (existed) {
        await this.prismaService.dossierMember.update({
          where: { dossier_member_id: existed.dossier_member_id },
          data: {
            dossier_role_id: m.dossier_role_id,
            deleted_at: null,
          },
        });
      } else {
        await this.prismaService.dossierMember.create({
          data: {
            dossier_id,
            user_id: m.user_id,
            dossier_role_id: m.dossier_role_id,
          },
        });
      }
    }

    const keepUserIds = new Set(membersData.map(m => m.user_id));
    for (const old of oldMembers) {
      if (!keepUserIds.has(old.user_id) && old.deleted_at === null) {
        await this.prismaService.dossierMember.update({
          where: { dossier_member_id: old.dossier_member_id },
          data: { deleted_at: new Date() }
        });
      }
    }
  }

  async deleteDossier(dossier_id: number) {
    return await this.prismaService.dossier.update({
      where: { dossier_id },
      data: { deleted_at: new Date() }
    })
  }

  async addResource(id: number, body: AddResourceDto) {
    if (body.glossary_ids) {
      await this.updateGlossaryLinks(id, body.glossary_ids);
    }

    if (body.tm_ids) {
      await this.updateTmLinks(id, body.tm_ids);
    }

    return { success: true };
  }

  async addMembers(id: number, body: AddMemberDossierDto) {
    if (body.members) {
      await this.updateDossierMembers(id, body.members);
    }
    return { success: true };
  }

  async deleteResource(body: { dossier_id: number, glossary_id?: number, tm_id?: number, user_id?: number }) {
    if (body.glossary_id) {
      await this.prismaService.dossierGlossary.update({
        where: { dossier_id_glossary_id: { dossier_id: body.dossier_id, glossary_id: body.glossary_id } },
        data: { deleted_at: new Date() }
      });
    }

    if (body.tm_id) {
      await this.prismaService.dossierTM.update({
        where: { dossier_id_tm_id: { dossier_id: body.dossier_id, tm_id: body.tm_id } },
        data: { deleted_at: new Date() }
      });
    }

    if (body.user_id) {
      await this.prismaService.dossierMember.update({
        where: { dossier_id_user_id: { dossier_id: body.dossier_id, user_id: body.user_id } },
        data: { deleted_at: new Date() }
      });
    }

    return { success: true };
  }

  async updateRoleMember(body: { dossier_id: number, user_id: number, role_id: number }) {
    return await this.prismaService.dossierMember.update({
      where: { dossier_id_user_id: { dossier_id: body.dossier_id, user_id: body.user_id } },
      data: { dossier_role_id: body.role_id }
    });
  }

  async getDossierDetailResource(body: { dossier_id: number, glossary_id?: number, tm_id?: number }) {
    let resource;
    if (body.glossary_id) {
      resource = this.userGlossaryService.getOne(body.glossary_id);
    }
    if (body.tm_id) {
      resource = this.translationMemoryService.getOne(body.tm_id, {});
    }
    return resource;
  }
}
