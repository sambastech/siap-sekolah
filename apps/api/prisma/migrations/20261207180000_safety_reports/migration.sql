-- CreateEnum
CREATE TYPE "SafetyCategory" AS ENUM ('PHYSICAL', 'PSYCHOLOGICAL', 'BULLYING', 'SEXUAL', 'DISCRIMINATION', 'CYBER', 'OTHER');

-- CreateEnum
CREATE TYPE "SafetyReportStatus" AS ENUM ('RECEIVED', 'IN_REVIEW', 'COLLABORATIVE', 'REFERRED', 'CLOSED');

-- CreateEnum
CREATE TYPE "SafetyOutcome" AS ENUM ('PROVEN', 'NOT_PROVEN');

-- CreateTable
CREATE TABLE "safety_reports" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "reporter_school_user_id" UUID,
    "reporter_student_id" UUID,
    "anonymous" BOOLEAN NOT NULL DEFAULT false,
    "category" "SafetyCategory" NOT NULL,
    "incident_date" DATE,
    "location" TEXT,
    "involved" TEXT,
    "description" TEXT NOT NULL,
    "status" "SafetyReportStatus" NOT NULL DEFAULT 'RECEIVED',
    "outcome" "SafetyOutcome",
    "conclusion" TEXT,
    "recommendation" TEXT,
    "recovery" TEXT,
    "referred_at" TIMESTAMPTZ(3),
    "closed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "safety_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "safety_report_logs" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "report_id" UUID NOT NULL,
    "actor_school_user_id" UUID,
    "status" "SafetyReportStatus" NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "safety_report_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "safety_reports_school_id_status_idx" ON "safety_reports"("school_id", "status");

-- CreateIndex
CREATE INDEX "safety_reports_school_id_reporter_school_user_id_idx" ON "safety_reports"("school_id", "reporter_school_user_id");

-- CreateIndex
CREATE INDEX "safety_reports_school_id_reporter_student_id_idx" ON "safety_reports"("school_id", "reporter_student_id");

-- CreateIndex
CREATE UNIQUE INDEX "safety_reports_school_id_code_key" ON "safety_reports"("school_id", "code");

-- CreateIndex
CREATE INDEX "safety_report_logs_report_id_idx" ON "safety_report_logs"("report_id");

-- AddForeignKey
ALTER TABLE "safety_reports" ADD CONSTRAINT "safety_reports_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "safety_report_logs" ADD CONSTRAINT "safety_report_logs_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "safety_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

