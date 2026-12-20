-- CreateEnum
CREATE TYPE "NotificationAudience" AS ENUM ('PLATFORM', 'SCHOOL');

-- AlterTable
ALTER TABLE "schools" ADD COLUMN     "custom_domain_requested_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "audience" "NotificationAudience" NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "link" TEXT,
    "permission" TEXT,
    "read_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notifications_audience_read_at_created_at_idx" ON "notifications"("audience", "read_at", "created_at");

-- CreateIndex
CREATE INDEX "notifications_school_id_audience_created_at_idx" ON "notifications"("school_id", "audience", "created_at");

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

