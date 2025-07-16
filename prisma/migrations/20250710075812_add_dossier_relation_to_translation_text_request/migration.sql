-- AlterTable
ALTER TABLE "TranslationTextRequest" ADD COLUMN     "dossier_id" INTEGER;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "Dossier"("dossier_id") ON DELETE SET NULL ON UPDATE CASCADE;
