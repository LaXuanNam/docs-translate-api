/*
  Warnings:

  - You are about to drop the column `custom_endpoInt` on the `AIModel` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "AIModel" DROP COLUMN "custom_endpoInt",
ADD COLUMN     "custom_endpoint" TEXT;
