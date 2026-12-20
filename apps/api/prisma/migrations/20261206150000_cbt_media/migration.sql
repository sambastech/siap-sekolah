-- CreateEnum
CREATE TYPE "CbtMediaKind" AS ENUM ('IMAGE', 'AUDIO');

-- CreateTable
CREATE TABLE "cbt_media" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "kind" "CbtMediaKind" NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "stored_name" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cbt_media_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cbt_media_school_id_idx" ON "cbt_media"("school_id");

-- AddForeignKey
ALTER TABLE "cbt_media" ADD CONSTRAINT "cbt_media_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

