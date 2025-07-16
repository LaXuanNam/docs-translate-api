-- AlterTable
ALTER TABLE "TranslationTextRequest" ADD COLUMN     "ai_model_id" INTEGER;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_ai_model_id_fkey" FOREIGN KEY ("ai_model_id") REFERENCES "AIModel"("id") ON DELETE SET NULL ON UPDATE CASCADE;
