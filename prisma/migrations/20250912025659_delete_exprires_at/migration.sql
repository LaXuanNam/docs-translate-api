/*
  Warnings:

  - You are about to drop the column `expiresAt` on the `FileTranslationRequest` table. All the data in the column will be lost.
  - You are about to drop the column `expiresAt` on the `TranslationTextRequest` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "FileTranslationRequest" DROP COLUMN "expiresAt";

-- AlterTable
ALTER TABLE "TranslationTextRequest" DROP COLUMN "expiresAt";
