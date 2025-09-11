/*
  Warnings:

  - You are about to drop the column `prompt_id` on the `FileTranslationRequest` table. All the data in the column will be lost.
  - You are about to drop the column `prompt_id` on the `TranslationTextRequest` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "FileTranslationRequest" DROP COLUMN "prompt_id",
ADD COLUMN     "prompt_text" TEXT;

-- AlterTable
ALTER TABLE "TranslationTextRequest" DROP COLUMN "prompt_id",
ADD COLUMN     "prompt_text" TEXT;
