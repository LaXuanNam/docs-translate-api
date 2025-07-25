import { Injectable } from '@nestjs/common';
import { UserDto } from '../users/dto/user.dto';
import { ContextProvider } from 'libs/utils/providers/context.provider';
import { CreateDossierDto } from './dto/create-dossier.dto';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { Field_directory, FIELD_DIRECTORY_LABELS, Formality, FORMALITY_LABELS, Tone, TONE_LABELS } from 'libs/utils/enum';

@Injectable()
export class DossierService {
  constructor(
    private readonly prismaService: PrismaService
  ) { }

  async listDossierAll() {
    const user = ContextProvider.getAuthUser<UserDto>();
    const user_id = user.user_id;
    console.log('>>>>>>>>>>>user', user);

    const dossiers = await this.prismaService.dossier.findMany({
      where: {
        deleted_at: null,
        OR: [
          { created_by: user_id, },
          {
            DossierMember: {
              some: {
                user_id: user_id,
              },
            },
          }
        ]

      },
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
          select: {
            dossier_member_id: true,
            dossier_role: {
              select: {
                role_type: true,
              }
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

    if (Array.isArray(body.viewers)) {
      for (const uid of body.viewers) {
        if (!userIdsAdded.has(uid)) {
          membersData.push({ user_id: uid, dossier_role_id: roleMap['VIEWER'] });
          userIdsAdded.add(uid);
        }
      }
    }
    if (Array.isArray(body.editors)) {
      for (const uid of body.editors) {
        if (!userIdsAdded.has(uid)) {
          membersData.push({ user_id: uid, dossier_role_id: roleMap['EDITOR'] });
          userIdsAdded.add(uid);
        }
      }
    }
    if (Array.isArray(body.managers)) {
      for (const uid of body.managers) {
        if (!userIdsAdded.has(uid)) {
          membersData.push({ user_id: uid, dossier_role_id: roleMap['OWNER'] });
          userIdsAdded.add(uid);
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
}
