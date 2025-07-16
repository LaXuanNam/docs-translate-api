/*
  Warnings:

  - You are about to drop the column `languageLanguage_id` on the `TranslationTextRequest` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "TranslationTextRequest" DROP CONSTRAINT "TranslationTextRequest_languageLanguage_id_fkey";

-- AlterTable
ALTER TABLE "TranslationTextRequest" DROP COLUMN "languageLanguage_id";
