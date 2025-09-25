/*
  Warnings:

  - A unique constraint covering the columns `[dossier_type]` on the table `DossierPermission` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[role_type]` on the table `DossierRole` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[permission_type]` on the table `ProjectPermission` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[role_type]` on the table `ProjectRole` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[permission_type]` on the table `SystemPermission` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[role_name]` on the table `SystemRole` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "DossierPermission" ALTER COLUMN "dossier_type" DROP DEFAULT;

-- AlterTable
ALTER TABLE "DossierRole" ALTER COLUMN "role_type" DROP DEFAULT;

-- AlterTable
ALTER TABLE "ProjectPermission" ALTER COLUMN "permission_type" DROP DEFAULT;

-- AlterTable
ALTER TABLE "ProjectRole" ALTER COLUMN "role_type" DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX "DossierPermission_dossier_type_key" ON "DossierPermission"("dossier_type");

-- CreateIndex
CREATE UNIQUE INDEX "DossierRole_role_type_key" ON "DossierRole"("role_type");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectPermission_permission_type_key" ON "ProjectPermission"("permission_type");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectRole_role_type_key" ON "ProjectRole"("role_type");

-- CreateIndex
CREATE UNIQUE INDEX "SystemPermission_permission_type_key" ON "SystemPermission"("permission_type");

-- CreateIndex
CREATE UNIQUE INDEX "SystemRole_role_name_key" ON "SystemRole"("role_name");
