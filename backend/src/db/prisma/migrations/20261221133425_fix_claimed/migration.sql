/*
  Warnings:

  - You are about to drop the column `calimed_at` on the `image_cleaning_log` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "image_cleaning_log" DROP COLUMN "calimed_at",
ADD COLUMN     "claimed_at" TIMESTAMPTZ(6);
