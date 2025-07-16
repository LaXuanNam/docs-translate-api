-- AlterTable
ALTER TABLE "FileTranslationRequest" ADD COLUMN     "ai_module_id" INTEGER;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_ai_module_id_fkey" FOREIGN KEY ("ai_module_id") REFERENCES "AIModel"("id") ON DELETE SET NULL ON UPDATE CASCADE;
