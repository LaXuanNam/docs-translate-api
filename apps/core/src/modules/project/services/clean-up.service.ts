import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from 'libs/modules/prisma/prisma.service';

@Injectable()
export class CleanUpService {
    constructor(private readonly prisma: PrismaService) { }

    @Cron('*/10 * * * *')
    async deleteExpiredDrafts() {
        const now = new Date();
        const minutesAgo = new Date(now.getTime() - 10 * 60 * 1000);

        const expiredFiles = await this.prisma.fileTranslationRequest.findMany({
            where: {
                project_id: null,
                expiresAt: { lt: minutesAgo }
            }
        });
        const expiredIds = expiredFiles.map(f => f.translation_request_id);

        await this.prisma.fileTranslationResult.deleteMany({
            where: { translation_request_id: { in: expiredIds } }
        });

        await this.prisma.fileTranslationRequest.deleteMany({
            where: { translation_request_id: { in: expiredIds } }
        });

        await this.prisma.translationTextRequest.deleteMany({
            where: {
                project_id: null,
                expiresAt: { lt: minutesAgo }
            }
        });
    }
}
