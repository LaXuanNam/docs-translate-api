/*
  Warnings:

  - You are about to drop the `configs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `log_actions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `users` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "Status_user" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "Status_file" AS ENUM ('UPLOAD', 'COMPLETED');

-- CreateEnum
CREATE TYPE "Status_project" AS ENUM ('ACTIVE', 'COMPLETE', 'PAUSE');

-- DropTable
DROP TABLE "configs";

-- DropTable
DROP TABLE "log_actions";

-- DropTable
DROP TABLE "users";

-- DropEnum
DROP TYPE "Role";

-- DropEnum
DROP TYPE "StatusLogAction";

-- DropEnum
DROP TYPE "ValueType";

-- CreateTable
CREATE TABLE "SystemRole" (
    "system_role_id" SERIAL NOT NULL,
    "role_name" TEXT NOT NULL,

    CONSTRAINT "SystemRole_pkey" PRIMARY KEY ("system_role_id")
);

-- CreateTable
CREATE TABLE "ProjectRole" (
    "project_role_id" SERIAL NOT NULL,
    "role_name" TEXT NOT NULL,

    CONSTRAINT "ProjectRole_pkey" PRIMARY KEY ("project_role_id")
);

-- CreateTable
CREATE TABLE "SystemPermission" (
    "system_permission_id" SERIAL NOT NULL,
    "permission_name" TEXT NOT NULL,

    CONSTRAINT "SystemPermission_pkey" PRIMARY KEY ("system_permission_id")
);

-- CreateTable
CREATE TABLE "ProjectPermission" (
    "project_permission_id" SERIAL NOT NULL,
    "permission_name" TEXT NOT NULL,

    CONSTRAINT "ProjectPermission_pkey" PRIMARY KEY ("project_permission_id")
);

-- CreateTable
CREATE TABLE "SystemRolePermission" (
    "system_role_id" INTEGER NOT NULL,
    "system_permission_id" INTEGER NOT NULL,

    CONSTRAINT "SystemRolePermission_pkey" PRIMARY KEY ("system_role_id","system_permission_id")
);

-- CreateTable
CREATE TABLE "ProjectRolePermission" (
    "project_role_id" INTEGER NOT NULL,
    "project_permission_id" INTEGER NOT NULL,

    CONSTRAINT "ProjectRolePermission_pkey" PRIMARY KEY ("project_role_id","project_permission_id")
);

-- CreateTable
CREATE TABLE "User" (
    "user_id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "system_role_id" INTEGER NOT NULL,
    "status" "Status_user" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "Project" (
    "project_id" SERIAL NOT NULL,
    "project_name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "Status_project" NOT NULL,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "Project_pkey" PRIMARY KEY ("project_id")
);

-- CreateTable
CREATE TABLE "ProjectMember" (
    "id" SERIAL NOT NULL,
    "project_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "project_role_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "ProjectMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Language" (
    "language_id" SERIAL NOT NULL,
    "language_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Language_pkey" PRIMARY KEY ("language_id")
);

-- CreateTable
CREATE TABLE "Profile" (
    "profile_id" SERIAL NOT NULL,
    "profile_name" TEXT NOT NULL,
    "source_lang_id" INTEGER NOT NULL,
    "target_lang_id" INTEGER NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("profile_id")
);

-- CreateTable
CREATE TABLE "Prompt" (
    "prompt_id" SERIAL NOT NULL,
    "prompt_name" TEXT NOT NULL,
    "prompt_text" TEXT NOT NULL,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "Prompt_pkey" PRIMARY KEY ("prompt_id")
);

-- CreateTable
CREATE TABLE "FileTranslationRequest" (
    "translation_request_id" SERIAL NOT NULL,
    "project_id" INTEGER NOT NULL,
    "created_by" INTEGER NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "source_lang_id" INTEGER NOT NULL,
    "target_lang_id" INTEGER NOT NULL,
    "profile_id" INTEGER NOT NULL,
    "prompt_id" INTEGER NOT NULL,
    "word_count" INTEGER NOT NULL,
    "status" "Status_file" NOT NULL,
    "progress" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "languageLanguage_id" INTEGER,

    CONSTRAINT "FileTranslationRequest_pkey" PRIMARY KEY ("translation_request_id")
);

-- CreateTable
CREATE TABLE "FileTranslationResult" (
    "translation_result_id" SERIAL NOT NULL,
    "translation_request_id" INTEGER NOT NULL,
    "glossary_id" INTEGER NOT NULL,
    "tm_id" INTEGER NOT NULL,
    "segment_order" INTEGER NOT NULL,
    "source_text" TEXT NOT NULL,
    "translated_text" TEXT NOT NULL,
    "is_edited" BOOLEAN NOT NULL,
    "edited_by" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "FileTranslationResult_pkey" PRIMARY KEY ("translation_result_id")
);

-- CreateTable
CREATE TABLE "TranslationTextRequest" (
    "text_request_id" SERIAL NOT NULL,
    "project_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "source_lang_id" INTEGER NOT NULL,
    "target_lang_id" INTEGER NOT NULL,
    "profile_id" INTEGER NOT NULL,
    "prompt_id" INTEGER NOT NULL,
    "source_text" TEXT NOT NULL,
    "translated_text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "languageLanguage_id" INTEGER,

    CONSTRAINT "TranslationTextRequest_pkey" PRIMARY KEY ("text_request_id")
);

-- CreateTable
CREATE TABLE "UserGlossary" (
    "glossary_id" SERIAL NOT NULL,
    "created_by" INTEGER NOT NULL,
    "glossary_name" TEXT NOT NULL,
    "source_lang_id" INTEGER NOT NULL,
    "target_lang_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "UserGlossary_pkey" PRIMARY KEY ("glossary_id")
);

-- CreateTable
CREATE TABLE "UserGlossaryEntry" (
    "entry_id" SERIAL NOT NULL,
    "glossary_id" INTEGER NOT NULL,
    "source_term" TEXT NOT NULL,
    "target_term" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "UserGlossaryEntry_pkey" PRIMARY KEY ("entry_id")
);

-- CreateTable
CREATE TABLE "TranslationMemory" (
    "tm_id" SERIAL NOT NULL,
    "created_by" INTEGER NOT NULL,
    "tm_name" TEXT NOT NULL,
    "source_lang_id" INTEGER NOT NULL,
    "target_lang_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "TranslationMemory_pkey" PRIMARY KEY ("tm_id")
);

-- CreateTable
CREATE TABLE "TranslationMemoryEntry" (
    "entry_id" SERIAL NOT NULL,
    "tm_id" INTEGER NOT NULL,
    "source_text" TEXT NOT NULL,
    "target_text" TEXT NOT NULL,
    "usage_count" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "TranslationMemoryEntry_pkey" PRIMARY KEY ("entry_id")
);

-- CreateTable
CREATE TABLE "Dossier" (
    "dossier_id" SERIAL NOT NULL,
    "dossier_name" TEXT NOT NULL,
    "source_lang_id" INTEGER NOT NULL,
    "target_lang_id" INTEGER NOT NULL,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "Dossier_pkey" PRIMARY KEY ("dossier_id")
);

-- CreateTable
CREATE TABLE "DossierGlossary" (
    "id" SERIAL NOT NULL,
    "dossier_id" INTEGER NOT NULL,
    "glossary_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "DossierGlossary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DossierTM" (
    "id" SERIAL NOT NULL,
    "dossier_id" INTEGER NOT NULL,
    "tm_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "DossierTM_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIModel" (
    "id" SERIAL NOT NULL,
    "name_model" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "api_key" TEXT NOT NULL,
    "custom_endpoInt" TEXT,
    "max_token" INTEGER NOT NULL,
    "temperature" DOUBLE PRECISION NOT NULL,
    "top_p" DOUBLE PRECISION NOT NULL,
    "create_by" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "AIModel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectMember_project_id_user_id_key" ON "ProjectMember"("project_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "Language_language_code_key" ON "Language"("language_code");

-- CreateIndex
CREATE UNIQUE INDEX "DossierGlossary_dossier_id_glossary_id_key" ON "DossierGlossary"("dossier_id", "glossary_id");

-- CreateIndex
CREATE UNIQUE INDEX "DossierTM_dossier_id_tm_id_key" ON "DossierTM"("dossier_id", "tm_id");

-- AddForeignKey
ALTER TABLE "SystemRolePermission" ADD CONSTRAINT "SystemRolePermission_system_role_id_fkey" FOREIGN KEY ("system_role_id") REFERENCES "SystemRole"("system_role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SystemRolePermission" ADD CONSTRAINT "SystemRolePermission_system_permission_id_fkey" FOREIGN KEY ("system_permission_id") REFERENCES "SystemPermission"("system_permission_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectRolePermission" ADD CONSTRAINT "ProjectRolePermission_project_role_id_fkey" FOREIGN KEY ("project_role_id") REFERENCES "ProjectRole"("project_role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectRolePermission" ADD CONSTRAINT "ProjectRolePermission_project_permission_id_fkey" FOREIGN KEY ("project_permission_id") REFERENCES "ProjectPermission"("project_permission_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_system_role_id_fkey" FOREIGN KEY ("system_role_id") REFERENCES "SystemRole"("system_role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_project_role_id_fkey" FOREIGN KEY ("project_role_id") REFERENCES "ProjectRole"("project_role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prompt" ADD CONSTRAINT "Prompt_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "Profile"("profile_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "Prompt"("prompt_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_languageLanguage_id_fkey" FOREIGN KEY ("languageLanguage_id") REFERENCES "Language"("language_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_translation_request_id_fkey" FOREIGN KEY ("translation_request_id") REFERENCES "FileTranslationRequest"("translation_request_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_glossary_id_fkey" FOREIGN KEY ("glossary_id") REFERENCES "UserGlossary"("glossary_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_tm_id_fkey" FOREIGN KEY ("tm_id") REFERENCES "TranslationMemory"("tm_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_edited_by_fkey" FOREIGN KEY ("edited_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "Profile"("profile_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "Prompt"("prompt_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_languageLanguage_id_fkey" FOREIGN KEY ("languageLanguage_id") REFERENCES "Language"("language_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGlossary" ADD CONSTRAINT "UserGlossary_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGlossary" ADD CONSTRAINT "UserGlossary_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGlossary" ADD CONSTRAINT "UserGlossary_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGlossaryEntry" ADD CONSTRAINT "UserGlossaryEntry_glossary_id_fkey" FOREIGN KEY ("glossary_id") REFERENCES "UserGlossary"("glossary_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationMemory" ADD CONSTRAINT "TranslationMemory_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationMemory" ADD CONSTRAINT "TranslationMemory_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationMemory" ADD CONSTRAINT "TranslationMemory_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationMemoryEntry" ADD CONSTRAINT "TranslationMemoryEntry_tm_id_fkey" FOREIGN KEY ("tm_id") REFERENCES "TranslationMemory"("tm_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dossier" ADD CONSTRAINT "Dossier_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dossier" ADD CONSTRAINT "Dossier_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dossier" ADD CONSTRAINT "Dossier_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierGlossary" ADD CONSTRAINT "DossierGlossary_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "Dossier"("dossier_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierGlossary" ADD CONSTRAINT "DossierGlossary_glossary_id_fkey" FOREIGN KEY ("glossary_id") REFERENCES "UserGlossary"("glossary_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierTM" ADD CONSTRAINT "DossierTM_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "Dossier"("dossier_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierTM" ADD CONSTRAINT "DossierTM_tm_id_fkey" FOREIGN KEY ("tm_id") REFERENCES "TranslationMemory"("tm_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIModel" ADD CONSTRAINT "AIModel_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
