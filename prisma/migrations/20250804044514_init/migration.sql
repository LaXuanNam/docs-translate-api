/*
  Warnings:

  - You are about to drop the `configs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `log_actions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "configs";

-- DropTable
DROP TABLE "log_actions";

-- DropEnum
DROP TYPE "StatusLogAction";

-- DropEnum
DROP TYPE "ValueType";
