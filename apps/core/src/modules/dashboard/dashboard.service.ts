import { Injectable } from '@nestjs/common';
import { UpdateDashboardDto } from './dto/update-dashboard.dto';
import { PrismaService } from 'libs/modules/prisma/prisma.service';
import { Status_file, Status_user } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(private readonly prismaService: PrismaService) {}

  //thong ke tong so luong file da dich
  async totalTranslatedFile() {
    const totalTranslatedFiles =
      await this.prismaService.fileTranslationRequest.count({
        where: {
          status: Status_file.COMPLETED,
          deleted_at: null,
        },
      });
    const countTranslateFileInMonth =
      await this.prismaService.fileTranslationRequest.count({
        where: {
          status: Status_file.COMPLETED,
          deleted_at: null,
          created_at: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      });
    return { totalTranslatedFiles, countTranslateFileInMonth };
  }

  //thong ke tong so luong ngon ngu
  async totalLanguage() {
    const totalLanguage = await this.prismaService.language.count();
    return totalLanguage;
  }

  //thong ke tong so luong nguoi dung
  async totalActiveUser() {
    const totalActiveUser = await this.prismaService.user.count({
      where: {
        deleted_at: null,
        status: Status_user.ACTIVE,
      },
    });
    const totalActiveUserInMonth = await this.prismaService.user.count({
      where: {
        deleted_at: null,
        status: Status_user.ACTIVE,
        created_at: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      },
    });
    return { totalActiveUser, totalActiveUserInMonth };
  }

  //thong ke so luong entry trong translation memory
  async totalTranslationMemoryEntries() {
    const totalTranslationMemory =
      await this.prismaService.translationMemoryEntry.count({
        where: {
          translation_memory: {
            deleted_at: null,
          },
        },
      });
    const countTranslationMemoryInMonth =
      await this.prismaService.translationMemoryEntry.count({
        where: {
          translation_memory: {
            deleted_at: null,
          },
          created_at: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      });
    return { totalTranslationMemory, countTranslationMemoryInMonth };
  }

  //thong ke dich thuat
  async statisticsTranslation() {
    const totalTranslatedText =
      await this.prismaService.translationTextRequest.count({
        where: {
          status: Status_file.COMPLETED,
          deleted_at: null,
        },
      });
    const totalTranslatedFile =
      await this.prismaService.fileTranslationRequest.count({
        where: {
          status: Status_file.COMPLETED,
          deleted_at: null,
        },
      });
    return {
      totalTranslatedText,
      totalTranslatedFile,
    };
  }

  //thong ke hoat dong gan day cua nguoi dung
}
