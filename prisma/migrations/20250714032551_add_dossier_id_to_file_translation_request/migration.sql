-- DropForeignKey
ALTER TABLE "FileTranslationRequest" DROP CONSTRAINT "FileTranslationRequest_project_id_fkey";

-- AlterTable
ALTER TABLE "FileTranslationRequest" ADD COLUMN     "dossier_id" INTEGER,
ALTER COLUMN "project_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "Dossier"("dossier_id") ON DELETE SET NULL ON UPDATE CASCADE;
