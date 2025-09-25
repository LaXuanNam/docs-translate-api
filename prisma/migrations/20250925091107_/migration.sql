-- CreateEnum
CREATE TYPE "RoleOfSystem" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "ValueType" AS ENUM ('NUMBER', 'STRING', 'Boolean');

-- CreateEnum
CREATE TYPE "StatusLogAction" AS ENUM ('INACTIVE', 'ACTIVE');

-- CreateEnum
CREATE TYPE "Status_user" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "Status_file" AS ENUM ('UPLOAD', 'COMPLETED', 'ERROR', 'PENDING', 'DRAFT');

-- CreateEnum
CREATE TYPE "Status_project" AS ENUM ('ACTIVE', 'COMPLETE', 'PAUSE');

-- CreateEnum
CREATE TYPE "Status_text" AS ENUM ('COMPLETED', 'DRAFT');

-- CreateEnum
CREATE TYPE "ProjectRoleType" AS ENUM ('OWNER', 'EDITOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "ProjectRolePermissionType" AS ENUM ('DELETE_PROJECT', 'UPDATE_PROJECT', 'READ_PROJECT', 'ADD_MEMBER', 'DELETE_MEMBER', 'UPDATE_MEMBER', 'TRANSLATIONS_TEXT', 'TRANSLATIONS_FILE', 'READ_TEXT', 'READ_FILE');

-- CreateEnum
CREATE TYPE "Field_directory" AS ENUM ('ENGINEERING', 'LEGAL', 'HEALTHCARE', 'BUSINESS', 'MARKETING', 'FINANCE', 'EDUCATION');

-- CreateEnum
CREATE TYPE "LanguageCode" AS ENUM ('vi', 'en', 'ja', 'ko', 'zh', 'fr', 'de');

-- CreateEnum
CREATE TYPE "AIModelProvider" AS ENUM ('OpenAI', 'Anthropic', 'Google', 'Groq', 'xAI');

-- CreateEnum
CREATE TYPE "PermissionTypeOfSystem" AS ENUM ('TRANSLATE_DOCS', 'TRANSLATE_FILE', 'CREATE_PROJECT', 'READ_PROJECT', 'UPDATE_PROJECT', 'DELETE_PROJECT', 'CREATE_GLOSSARY', 'READ_GLOSSARY', 'UPDATE_GLOSSARY', 'DELETE_GLOSSARY', 'CREATE_TRANSLATION_MEMORY', 'READ_TRANSLATION_MEMORY', 'UPDATE_TRANSLATION_MEMORY', 'DELETE_TRANSLATION_MEMORY', 'CREATE_PROFILES', 'READ_PROFILES', 'UPDATE_PROFILES', 'DELETE_PROFILES', 'CREATE_AI_MODELS', 'READ_AI_MODELS', 'UPDATE_AI_MODELS', 'DELETE_AI_MODELS', 'MANAGE_USERS', 'MANAGE_SETTINGS');

-- CreateEnum
CREATE TYPE "Tone" AS ENUM ('PROFESSIONAL', 'FRIENDLY', 'SERIOUS', 'CREATIVE', 'NEUTRAL');

-- CreateEnum
CREATE TYPE "Formality" AS ENUM ('VERYFORMAL', 'FORMAL', 'MEDIUM', 'COMFORTABLE', 'VERYCOMFORTABLE');

-- CreateEnum
CREATE TYPE "DossierRoleType" AS ENUM ('OWNER', 'EDITOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "DossierPermissionType" AS ENUM ('READ_DOSSIER', 'UPDATE_DOSSIER', 'DELETE_DOSSIER', 'ADD_MEMBER', 'DELETE_MEMBER', 'UPDATE_MEMBER', 'READ_RESOURCE', 'ADD_RESOURCE', 'DELETE_RESOURCE');

-- CreateTable
CREATE TABLE "configs" (
    "key" VARCHAR(255) NOT NULL,
    "valueType" "ValueType" NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configs_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "log_actions" (
    "id" BIGSERIAL NOT NULL,
    "url" TEXT NOT NULL,
    "method" VARCHAR(10) NOT NULL,
    "body" TEXT NOT NULL,
    "ip" VARCHAR(45) NOT NULL,
    "query" TEXT NOT NULL,
    "now" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data" TEXT NOT NULL,
    "timeCall" INTEGER NOT NULL,
    "status" "StatusLogAction" NOT NULL,
    "userId" BIGINT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "log_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemRole" (
    "system_role_id" SERIAL NOT NULL,
    "role_name" "RoleOfSystem" NOT NULL,

    CONSTRAINT "SystemRole_pkey" PRIMARY KEY ("system_role_id")
);

-- CreateTable
CREATE TABLE "ProjectRole" (
    "project_role_id" SERIAL NOT NULL,
    "role_type" "ProjectRoleType" NOT NULL,

    CONSTRAINT "ProjectRole_pkey" PRIMARY KEY ("project_role_id")
);

-- CreateTable
CREATE TABLE "DossierRole" (
    "dossier_role_id" SERIAL NOT NULL,
    "role_type" "DossierRoleType" NOT NULL,

    CONSTRAINT "DossierRole_pkey" PRIMARY KEY ("dossier_role_id")
);

-- CreateTable
CREATE TABLE "SystemPermission" (
    "system_permission_id" SERIAL NOT NULL,
    "permission_type" "PermissionTypeOfSystem" NOT NULL,

    CONSTRAINT "SystemPermission_pkey" PRIMARY KEY ("system_permission_id")
);

-- CreateTable
CREATE TABLE "ProjectPermission" (
    "project_permission_id" SERIAL NOT NULL,
    "permission_type" "ProjectRolePermissionType" NOT NULL,

    CONSTRAINT "ProjectPermission_pkey" PRIMARY KEY ("project_permission_id")
);

-- CreateTable
CREATE TABLE "DossierPermission" (
    "dossier_permission_id" SERIAL NOT NULL,
    "dossier_type" "DossierPermissionType" NOT NULL,

    CONSTRAINT "DossierPermission_pkey" PRIMARY KEY ("dossier_permission_id")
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
CREATE TABLE "DossierRolePermission" (
    "dossier_role_id" INTEGER NOT NULL,
    "dossier_permission_id" INTEGER NOT NULL,

    CONSTRAINT "DossierRolePermission_pkey" PRIMARY KEY ("dossier_role_id","dossier_permission_id")
);

-- CreateTable
CREATE TABLE "User" (
    "user_id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "system_role_id" INTEGER NOT NULL,
    "status" "Status_user" NOT NULL,
    "last_login" TIMESTAMP(3),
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
    "language_code" "LanguageCode" NOT NULL,

    CONSTRAINT "Language_pkey" PRIMARY KEY ("language_id")
);

-- CreateTable
CREATE TABLE "FileTranslationRequest" (
    "translation_request_id" SERIAL NOT NULL,
    "file_key" TEXT NOT NULL,
    "req_id" TEXT NOT NULL,
    "project_id" INTEGER,
    "created_by" INTEGER NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "size" INTEGER,
    "source_lang_id" INTEGER,
    "target_lang_id" INTEGER NOT NULL,
    "dossier_id" INTEGER,
    "prompt_text" TEXT,
    "ai_model_id" INTEGER,
    "word_count" INTEGER NOT NULL,
    "status" "Status_file" NOT NULL DEFAULT 'DRAFT',
    "progress" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "FileTranslationRequest_pkey" PRIMARY KEY ("translation_request_id")
);

-- CreateTable
CREATE TABLE "FileTranslationResult" (
    "translation_result_id" SERIAL NOT NULL,
    "translation_request_id" INTEGER NOT NULL,
    "glossary_id" INTEGER,
    "tm_id" INTEGER,
    "segment_order" INTEGER NOT NULL,
    "source_text" TEXT NOT NULL,
    "translated_text" TEXT NOT NULL,
    "is_edited" BOOLEAN NOT NULL,
    "edited_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "FileTranslationResult_pkey" PRIMARY KEY ("translation_result_id")
);

-- CreateTable
CREATE TABLE "TranslationTextRequest" (
    "text_request_id" SERIAL NOT NULL,
    "project_id" INTEGER,
    "user_id" INTEGER NOT NULL,
    "source_lang_id" INTEGER,
    "target_lang_id" INTEGER NOT NULL,
    "dossier_id" INTEGER,
    "prompt_text" TEXT,
    "ai_model_id" INTEGER,
    "source_text" TEXT NOT NULL,
    "translated_text" TEXT NOT NULL,
    "status" "Status_text" NOT NULL DEFAULT 'DRAFT',
    "req_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "TranslationTextRequest_pkey" PRIMARY KEY ("text_request_id")
);

-- CreateTable
CREATE TABLE "UserGlossary" (
    "glossary_id" SERIAL NOT NULL,
    "created_by" INTEGER NOT NULL,
    "glossary_name" TEXT NOT NULL,
    "description" TEXT,
    "category" "Field_directory" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "UserGlossary_pkey" PRIMARY KEY ("glossary_id")
);

-- CreateTable
CREATE TABLE "UserGlossaryEntry" (
    "entry_id" SERIAL NOT NULL,
    "glossary_id" INTEGER NOT NULL,
    "created_by" INTEGER NOT NULL,
    "original_term" TEXT NOT NULL,
    "translated_term" TEXT NOT NULL,
    "source_lang_id" INTEGER NOT NULL,
    "target_lang_id" INTEGER NOT NULL,
    "description" TEXT,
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
    "description" TEXT,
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
    "usage_count" INTEGER NOT NULL DEFAULT 0,
    "project_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "TranslationMemoryEntry_pkey" PRIMARY KEY ("entry_id")
);

-- CreateTable
CREATE TABLE "Dossier" (
    "dossier_id" SERIAL NOT NULL,
    "dossier_name" TEXT NOT NULL,
    "field" "Field_directory" NOT NULL DEFAULT 'ENGINEERING',
    "description" TEXT,
    "source_lang_id" INTEGER NOT NULL,
    "target_lang_id" INTEGER NOT NULL,
    "tone" "Tone" NOT NULL DEFAULT 'PROFESSIONAL',
    "formality" "Formality" NOT NULL DEFAULT 'FORMAL',
    "custom_instructions" TEXT,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "Dossier_pkey" PRIMARY KEY ("dossier_id")
);

-- CreateTable
CREATE TABLE "DossierMember" (
    "dossier_member_id" SERIAL NOT NULL,
    "dossier_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "dossier_role_id" INTEGER NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "DossierMember_pkey" PRIMARY KEY ("dossier_member_id")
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
    "spec_id" INTEGER NOT NULL,
    "api_key" TEXT NOT NULL,
    "custom_endPoint" TEXT,
    "max_token" INTEGER NOT NULL,
    "temperature" DOUBLE PRECISION NOT NULL,
    "top_p" DOUBLE PRECISION NOT NULL,
    "create_by" INTEGER NOT NULL,
    "last_connect" TIMESTAMP(3),
    "is_active" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "AIModel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIModelSpec" (
    "id" SERIAL NOT NULL,
    "provider" "AIModelProvider" NOT NULL,
    "name_model" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "AIModelSpec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Setting" (
    "id" SERIAL NOT NULL,
    "auto_save" BOOLEAN NOT NULL,
    "notifications" BOOLEAN NOT NULL,
    "default_language_id" INTEGER NOT NULL,
    "maximum_file_size" INTEGER NOT NULL,
    "session_time_out" INTEGER NOT NULL,
    "audit_log" BOOLEAN NOT NULL,
    "two_FA" BOOLEAN NOT NULL,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SystemRole_role_name_key" ON "SystemRole"("role_name");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectRole_role_type_key" ON "ProjectRole"("role_type");

-- CreateIndex
CREATE UNIQUE INDEX "DossierRole_role_type_key" ON "DossierRole"("role_type");

-- CreateIndex
CREATE UNIQUE INDEX "SystemPermission_permission_type_key" ON "SystemPermission"("permission_type");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectPermission_permission_type_key" ON "ProjectPermission"("permission_type");

-- CreateIndex
CREATE UNIQUE INDEX "DossierPermission_dossier_type_key" ON "DossierPermission"("dossier_type");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectMember_project_id_user_id_key" ON "ProjectMember"("project_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "Language_language_code_key" ON "Language"("language_code");

-- CreateIndex
CREATE UNIQUE INDEX "FileTranslationRequest_file_key_key" ON "FileTranslationRequest"("file_key");

-- CreateIndex
CREATE UNIQUE INDEX "FileTranslationRequest_req_id_key" ON "FileTranslationRequest"("req_id");

-- CreateIndex
CREATE UNIQUE INDEX "TranslationTextRequest_req_id_key" ON "TranslationTextRequest"("req_id");

-- CreateIndex
CREATE UNIQUE INDEX "DossierMember_dossier_id_user_id_key" ON "DossierMember"("dossier_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "DossierGlossary_dossier_id_glossary_id_key" ON "DossierGlossary"("dossier_id", "glossary_id");

-- CreateIndex
CREATE UNIQUE INDEX "DossierTM_dossier_id_tm_id_key" ON "DossierTM"("dossier_id", "tm_id");

-- CreateIndex
CREATE INDEX "AIModelSpec_provider_name_model_idx" ON "AIModelSpec"("provider", "name_model");

-- CreateIndex
CREATE UNIQUE INDEX "AIModelSpec_provider_name_model_key" ON "AIModelSpec"("provider", "name_model");

-- AddForeignKey
ALTER TABLE "SystemRolePermission" ADD CONSTRAINT "SystemRolePermission_system_role_id_fkey" FOREIGN KEY ("system_role_id") REFERENCES "SystemRole"("system_role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SystemRolePermission" ADD CONSTRAINT "SystemRolePermission_system_permission_id_fkey" FOREIGN KEY ("system_permission_id") REFERENCES "SystemPermission"("system_permission_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectRolePermission" ADD CONSTRAINT "ProjectRolePermission_project_role_id_fkey" FOREIGN KEY ("project_role_id") REFERENCES "ProjectRole"("project_role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectRolePermission" ADD CONSTRAINT "ProjectRolePermission_project_permission_id_fkey" FOREIGN KEY ("project_permission_id") REFERENCES "ProjectPermission"("project_permission_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierRolePermission" ADD CONSTRAINT "DossierRolePermission_dossier_role_id_fkey" FOREIGN KEY ("dossier_role_id") REFERENCES "DossierRole"("dossier_role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierRolePermission" ADD CONSTRAINT "DossierRolePermission_dossier_permission_id_fkey" FOREIGN KEY ("dossier_permission_id") REFERENCES "DossierPermission"("dossier_permission_id") ON DELETE RESTRICT ON UPDATE CASCADE;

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
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "Dossier"("dossier_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationRequest" ADD CONSTRAINT "FileTranslationRequest_ai_model_id_fkey" FOREIGN KEY ("ai_model_id") REFERENCES "AIModel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_translation_request_id_fkey" FOREIGN KEY ("translation_request_id") REFERENCES "FileTranslationRequest"("translation_request_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_glossary_id_fkey" FOREIGN KEY ("glossary_id") REFERENCES "UserGlossary"("glossary_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_tm_id_fkey" FOREIGN KEY ("tm_id") REFERENCES "TranslationMemory"("tm_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileTranslationResult" ADD CONSTRAINT "FileTranslationResult_edited_by_fkey" FOREIGN KEY ("edited_by") REFERENCES "User"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "Dossier"("dossier_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationTextRequest" ADD CONSTRAINT "TranslationTextRequest_ai_model_id_fkey" FOREIGN KEY ("ai_model_id") REFERENCES "AIModel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGlossary" ADD CONSTRAINT "UserGlossary_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGlossaryEntry" ADD CONSTRAINT "UserGlossaryEntry_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGlossaryEntry" ADD CONSTRAINT "UserGlossaryEntry_glossary_id_fkey" FOREIGN KEY ("glossary_id") REFERENCES "UserGlossary"("glossary_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGlossaryEntry" ADD CONSTRAINT "UserGlossaryEntry_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGlossaryEntry" ADD CONSTRAINT "UserGlossaryEntry_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationMemory" ADD CONSTRAINT "TranslationMemory_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationMemory" ADD CONSTRAINT "TranslationMemory_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationMemory" ADD CONSTRAINT "TranslationMemory_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationMemoryEntry" ADD CONSTRAINT "TranslationMemoryEntry_tm_id_fkey" FOREIGN KEY ("tm_id") REFERENCES "TranslationMemory"("tm_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranslationMemoryEntry" ADD CONSTRAINT "TranslationMemoryEntry_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dossier" ADD CONSTRAINT "Dossier_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dossier" ADD CONSTRAINT "Dossier_source_lang_id_fkey" FOREIGN KEY ("source_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dossier" ADD CONSTRAINT "Dossier_target_lang_id_fkey" FOREIGN KEY ("target_lang_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierMember" ADD CONSTRAINT "DossierMember_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "Dossier"("dossier_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierMember" ADD CONSTRAINT "DossierMember_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DossierMember" ADD CONSTRAINT "DossierMember_dossier_role_id_fkey" FOREIGN KEY ("dossier_role_id") REFERENCES "DossierRole"("dossier_role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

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

-- AddForeignKey
ALTER TABLE "AIModel" ADD CONSTRAINT "AIModel_spec_id_fkey" FOREIGN KEY ("spec_id") REFERENCES "AIModelSpec"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Setting" ADD CONSTRAINT "Setting_default_language_id_fkey" FOREIGN KEY ("default_language_id") REFERENCES "Language"("language_id") ON DELETE RESTRICT ON UPDATE CASCADE;
