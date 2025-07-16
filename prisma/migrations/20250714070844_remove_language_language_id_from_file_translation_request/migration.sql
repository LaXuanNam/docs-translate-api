/*
  Warnings:

  - You are about to drop the column `languageLanguage_id` on the `FileTranslationRequest` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "FileTranslationRequest" DROP CONSTRAINT "FileTranslationRequest_languageLanguage_id_fkey";

-- AlterTable
ALTER TABLE "FileTranslationRequest" DROP COLUMN "languageLanguage_id";
