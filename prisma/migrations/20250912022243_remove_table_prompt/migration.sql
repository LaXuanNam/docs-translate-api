/*
  Warnings:

  - You are about to drop the `Prompt` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "FileTranslationRequest" DROP CONSTRAINT "FileTranslationRequest_prompt_id_fkey";

-- DropForeignKey
ALTER TABLE "FileTranslationRequest" DROP CONSTRAINT "FileTranslationRequest_source_lang_id_fkey";

-- DropForeignKey
ALTER TABLE "Prompt" DROP CONSTRAINT "Prompt_created_by_fkey";

-- DropForeignKey
ALTER TABLE "TranslationTextRequest" DROP CONSTRAINT "TranslationTextRequest_prompt_id_fkey";

-- DropForeignKey
ALTER TABLE "TranslationTextRequest" DROP CONSTRAINT "TranslationTextRequest_source_lang_id_fkey";

-- AlterTable
ALTER TABLE "FileTranslationRequest" ALTER COLUMN "source_lang_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "TranslationTextRequest" ALTER COLUMN "source_lang_id" DROP NOT NULL;

-- DropTable
DROP TABLE "Prompt";

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE SET NULL ON UPDATE CASCADE;
