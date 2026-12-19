-- CreateEnum
CREATE TYPE "cleaning_status" AS ENUM ('pending', 'completed', 'failed');

-- CreateTable
CREATE TABLE "image_cleaning_log" (
    "id" UUID NOT NULL,
    "path_to_file" VARCHAR(500) NOT NULL,
    "directory" VARCHAR(100) NOT NULL,
    "status" "cleaning_status" NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "completed_at" TIMESTAMPTZ(6),

    CONSTRAINT "image_cleaning_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "image_cleaning_log_status_created_at_idx" ON "image_cleaning_log"("status", "created_at");
