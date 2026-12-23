-- CreateEnum
CREATE TYPE "media_type" AS ENUM ('IMAGE', 'TEXT');

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "media_type" "media_type" NOT NULL DEFAULT 'IMAGE',
ADD COLUMN     "original_file_name" VARCHAR(500);
