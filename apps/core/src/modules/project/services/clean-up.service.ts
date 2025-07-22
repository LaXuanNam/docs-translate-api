import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from 'libs/modules/prisma/prisma.service';

@Injectable()
export class CleanUpService {
    constructor(private readonly prisma: PrismaService) { }

    @Cron('*/10 * * * *')
    async deleteExpiredDrafts() {
        const now = new Date();
        console.log('>>>>>>>>>>>>> Cron job running at', new Date(), 'UTC', now);

        const expiredFiles = await this.prisma.fileTranslationRequest.findMany({
            where: {
                project_id: null,
                expiresAt: { lt: now }
            }
        });
        console.log('>>>>>>>>>expiredFiles', expiredFiles);
        const expiredIds = expiredFiles.map(f => f.translation_request_id);
        console.log('>>>>>>>>>expiredIds', expiredIds);

        await this.prisma.fileTranslationResult.deleteMany({
            where: { translation_request_id: { in: expiredIds } }
        });

        await this.prisma.fileTranslationRequest.deleteMany({
            where: { translation_request_id: { in: expiredIds } }
        });

        await this.prisma.translationTextRequest.deleteMany({
            where: {
                project_id: null,
                expiresAt: { lt: now }
            }
        });
    }
}
