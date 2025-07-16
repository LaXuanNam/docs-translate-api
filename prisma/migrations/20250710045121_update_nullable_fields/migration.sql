-- DropForeignKey
ALTER TABLE "FileTranslationRequest" DROP CONSTRAINT "FileTranslationRequest_profile_id_fkey";

-- DropForeignKey
ALTER TABLE "FileTranslationRequest" DROP CONSTRAINT "FileTranslationRequest_prompt_id_fkey";

-- DropForeignKey
ALTER TABLE "FileTranslationResult" DROP CONSTRAINT "FileTranslationResult_edited_by_fkey";

-- DropForeignKey
ALTER TABLE "FileTranslationResult" DROP CONSTRAINT "FileTranslationResult_glossary_id_fkey";

-- DropForeignKey
ALTER TABLE "FileTranslationResult" DROP CONSTRAINT "FileTranslationResult_tm_id_fkey";

-- DropForeignKey
ALTER TABLE "TranslationTextRequest" DROP CONSTRAINT "TranslationTextRequest_profile_id_fkey";

-- DropForeignKey
ALTER TABLE "TranslationTextRequest" DROP CONSTRAINT "TranslationTextRequest_project_id_fkey";

-- DropForeignKey
ALTER TABLE "TranslationTextRequest" DROP CONSTRAINT "TranslationTextRequest_prompt_id_fkey";

-- AlterTable
ALTER TABLE "FileTranslationRequest" ALTER COLUMN "profile_id" DROP NOT NULL,
ALTER COLUMN "prompt_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "FileTranslationResult" ALTER COLUMN "glossary_id" DROP NOT NULL,
ALTER COLUMN "tm_id" DROP NOT NULL,
ALTER COLUMN "edited_by" DROP NOT NULL;

-- AlterTable
ALTER TABLE "TranslationTextRequest" ALTER COLUMN "project_id" DROP NOT NULL,
ALTER COLUMN "profile_id" DROP NOT NULL,
ALTER COLUMN "prompt_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "Profile"("profile_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "Prompt"("prompt_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_glossary_id_fkey" FOREIGN KEY ("glossary_id") REFERENCES "UserGlossary"("glossary_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_tm_id_fkey" FOREIGN KEY ("tm_id") REFERENCES "TranslationMemory"("tm_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_edited_by_fkey" FOREIGN KEY ("edited_by") REFERENCES "User"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "Profile"("profile_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "Prompt"("prompt_id") ON DELETE SET NULL ON UPDATE CASCADE;
