/*
  Warnings:

  - A unique constraint covering the columns `[req_id]` on the table `FileTranslationRequest` will be added. If there are existing duplicate values, this will fail.
  - Made the column `req_id` on table `FileTranslationRequest` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "FileTranslationRequest" ALTER COLUMN "req_id" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "FileTranslationRequest_req_id_key" ON "FileTranslationRequest"("req_id");
