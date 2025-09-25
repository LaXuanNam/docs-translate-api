/*
  Warnings:

  - You are about to drop the column `name_model` on the `AIModel` table. All the data in the column will be lost.
  - You are about to drop the column `provider` on the `AIModel` table. All the data in the column will be lost.
  - Added the required column `spec_id` to the `AIModel` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "AIModel" DROP COLUMN "name_model",
DROP COLUMN "provider",
ADD COLUMN     "spec_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "SystemRole" ALTER COLUMN "role_name" DROP DEFAULT;

-- CreateTable
CREATE TABLE "AIModelSpec" (
    "id" SERIAL NOT NULL,
    "provider" "AIModelProvider" NOT NULL,
    "name_model" TEXT NOT NULL,

    CONSTRAINT "AIModelSpec_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AIModelSpec_provider_name_model_idx" ON "AIModelSpec"("provider", "name_model");

-- CreateIndex
CREATE UNIQUE INDEX "AIModelSpec_provider_name_model_key" ON "AIModelSpec"("provider", "name_model");

-- AddForeignKey
ALTER TABLE "AIModel" ADD CONSTRAINT "AIModel_spec_id_fkey" FOREIGN KEY ("spec_id") REFERENCES "AIModelSpec"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
