-- CreateEnum
CREATE TYPE "PklPlacementStatus" AS ENUM ('REGISTERED', 'ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PklJournalStatus" AS ENUM ('SUBMITTED', 'APPROVED', 'REVISION');

-- CreateTable
CREATE TABLE "pkl_partners" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "sector" TEXT,
    "address" TEXT,
    "city" TEXT,
    "contact_name" TEXT,
    "contact_phone" TEXT,
    "contact_email" TEXT,
    "quota" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pkl_partners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pkl_periods" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pkl_periods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pkl_placements" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "period_id" UUID NOT NULL,
    "partner_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "teacher_id" UUID,
    "mentor_name" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "status" "PklPlacementStatus" NOT NULL DEFAULT 'REGISTERED',
    "school_score" INTEGER,
    "industry_score" INTEGER,
    "final_score" INTEGER,
    "predicate" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pkl_placements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pkl_journals" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "placement_id" UUID NOT NULL,
    "journal_date" DATE NOT NULL,
    "activity" TEXT NOT NULL,
    "note" TEXT,
    "status" "PklJournalStatus" NOT NULL DEFAULT 'SUBMITTED',
    "teacher_comment" TEXT,
    "verified_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pkl_journals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pkl_partners_school_id_is_active_idx" ON "pkl_partners"("school_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "pkl_partners_school_id_name_key" ON "pkl_partners"("school_id", "name");

-- CreateIndex
CREATE INDEX "pkl_periods_school_id_is_active_idx" ON "pkl_periods"("school_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "pkl_periods_school_id_name_key" ON "pkl_periods"("school_id", "name");

-- CreateIndex
CREATE INDEX "pkl_placements_school_id_period_id_status_idx" ON "pkl_placements"("school_id", "period_id", "status");

-- CreateIndex
CREATE INDEX "pkl_placements_school_id_teacher_id_idx" ON "pkl_placements"("school_id", "teacher_id");

-- CreateIndex
CREATE INDEX "pkl_placements_student_id_idx" ON "pkl_placements"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "pkl_placements_period_id_student_id_key" ON "pkl_placements"("period_id", "student_id");

-- CreateIndex
CREATE INDEX "pkl_journals_school_id_placement_id_status_idx" ON "pkl_journals"("school_id", "placement_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "pkl_journals_placement_id_journal_date_key" ON "pkl_journals"("placement_id", "journal_date");

-- AddForeignKey
ALTER TABLE "pkl_partners" ADD CONSTRAINT "pkl_partners_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pkl_periods" ADD CONSTRAINT "pkl_periods_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pkl_periods" ADD CONSTRAINT "pkl_periods_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pkl_placements" ADD CONSTRAINT "pkl_placements_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pkl_placements" ADD CONSTRAINT "pkl_placements_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "pkl_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pkl_placements" ADD CONSTRAINT "pkl_placements_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "pkl_partners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pkl_placements" ADD CONSTRAINT "pkl_placements_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pkl_placements" ADD CONSTRAINT "pkl_placements_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pkl_journals" ADD CONSTRAINT "pkl_journals_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pkl_journals" ADD CONSTRAINT "pkl_journals_placement_id_fkey" FOREIGN KEY ("placement_id") REFERENCES "pkl_placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;
