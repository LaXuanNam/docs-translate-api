/*
  Warnings:

  - You are about to drop the column `ai_module_id` on the `FileTranslationRequest` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "FileTranslationRequest" DROP CONSTRAINT "FileTranslationRequest_ai_module_id_fkey";

-- AlterTable
ALTER TABLE "FileTranslationRequest" DROP COLUMN "ai_module_id",
ADD COLUMN     "ai_model_id" INTEGER;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_ai_model_id_fkey" FOREIGN KEY ("ai_model_id") REFERENCES "AIModel"("id") ON DELETE SET NULL ON UPDATE CASCADE;
