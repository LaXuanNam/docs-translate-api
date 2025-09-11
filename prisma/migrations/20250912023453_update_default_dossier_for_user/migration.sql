/*
  Warnings:

  - You are about to drop the column `isDefault` on the `Dossier` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Dossier" DROP COLUMN "isDefault";

-- AlterTable
ALTER TABLE "DossierMember" ADD COLUMN     "isDefault" BOOLEAN NOT NULL DEFAULT false;
