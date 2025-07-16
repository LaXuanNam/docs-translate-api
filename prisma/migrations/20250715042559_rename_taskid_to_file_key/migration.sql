/*
  Warnings:

  - You are about to drop the column `taskId` on the `FileTranslationRequest` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[file_key]` on the table `FileTranslationRequest` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `file_key` to the `FileTranslationRequest` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "FileTranslationRequest" RENAME COLUMN "taskId" TO "file_key";


-- CreateIndex
CREATE UNIQUE INDEX "FileTranslationRequest_file_key_key" ON "FileTranslationRequest"("file_key");
