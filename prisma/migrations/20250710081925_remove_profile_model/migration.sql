/*
  Warnings:

  - You are about to drop the column `profile_id` on the `FileTranslationRequest` table. All the data in the column will be lost.
  - You are about to drop the column `profile_id` on the `TranslationTextRequest` table. All the data in the column will be lost.
  - You are about to drop the `Profile` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "FileTranslationRequest" DROP CONSTRAINT "FileTranslationRequest_profile_id_fkey";

-- DropForeignKey
ALTER TABLE "Profile" DROP CONSTRAINT "Profile_source_lang_id_fkey";

-- DropForeignKey
ALTER TABLE "Profile" DROP CONSTRAINT "Profile_target_lang_id_fkey";

-- DropForeignKey
ALTER TABLE "TranslationTextRequest" DROP CONSTRAINT "TranslationTextRequest_profile_id_fkey";

-- AlterTable
ALTER TABLE "FileTranslationRequest" DROP COLUMN "profile_id";

-- AlterTable
ALTER TABLE "TranslationTextRequest" DROP COLUMN "profile_id";

-- DropTable
DROP TABLE "Profile";
