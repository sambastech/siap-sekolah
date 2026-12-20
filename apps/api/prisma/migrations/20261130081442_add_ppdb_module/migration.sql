-- CreateEnum
CREATE TYPE "PpdbPeriodStatus" AS ENUM ('DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PpdbApplicantStatus" AS ENUM ('SUBMITTED', 'REVISION_NEEDED', 'VERIFIED', 'ACCEPTED', 'WAITLIST', 'REJECTED', 'ENROLLED', 'WITHDRAWN');

-- CreateTable
CREATE TABLE "ppdb_periods" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "academic_year_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "registration_start" DATE NOT NULL,
    "registration_end" DATE NOT NULL,
    "announcement_date" DATE,
    "status" "PpdbPeriodStatus" NOT NULL DEFAULT 'DRAFT',
    "is_public_open" BOOLEAN NOT NULL DEFAULT true,
    "requirements" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ppdb_periods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ppdb_tracks" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "period_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "quota" INTEGER,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ppdb_tracks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ppdb_applicants" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "period_id" UUID NOT NULL,
    "track_id" UUID,
    "major_id" UUID,
    "registration_no" TEXT NOT NULL,
    "access_code" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "nisn" TEXT,
    "nik" TEXT,
    "gender" "Gender" NOT NULL,
    "birth_place" TEXT,
    "birth_date" DATE,
    "religion" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "previous_school" TEXT,
    "guardian_name" TEXT NOT NULL,
    "guardian_phone" TEXT,
    "guardian_relation" TEXT,
    "guardian_occupation" TEXT,
    "score" DECIMAL(6,2),
    "status" "PpdbApplicantStatus" NOT NULL DEFAULT 'SUBMITTED',
    "status_note" TEXT,
    "documents" JSONB NOT NULL DEFAULT '[]',
    "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" TIMESTAMPTZ(3),
    "verified_by_id" UUID,
    "decided_at" TIMESTAMPTZ(3),
    "decided_by_id" UUID,
    "converted_student_id" UUID,
    "enrolled_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ppdb_applicants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ppdb_periods_school_id_status_idx" ON "ppdb_periods"("school_id", "status");

-- CreateIndex
CREATE INDEX "ppdb_periods_school_id_academic_year_id_idx" ON "ppdb_periods"("school_id", "academic_year_id");

-- CreateIndex
CREATE INDEX "ppdb_tracks_school_id_period_id_idx" ON "ppdb_tracks"("school_id", "period_id");

-- CreateIndex
CREATE UNIQUE INDEX "ppdb_tracks_period_id_name_key" ON "ppdb_tracks"("period_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "ppdb_applicants_converted_student_id_key" ON "ppdb_applicants"("converted_student_id");

-- CreateIndex
CREATE INDEX "ppdb_applicants_school_id_period_id_status_idx" ON "ppdb_applicants"("school_id", "period_id", "status");

-- CreateIndex
CREATE INDEX "ppdb_applicants_school_id_full_name_idx" ON "ppdb_applicants"("school_id", "full_name");

-- CreateIndex
CREATE UNIQUE INDEX "ppdb_applicants_school_id_registration_no_key" ON "ppdb_applicants"("school_id", "registration_no");

-- AddForeignKey
ALTER TABLE "ppdb_periods" ADD CONSTRAINT "ppdb_periods_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_periods" ADD CONSTRAINT "ppdb_periods_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_tracks" ADD CONSTRAINT "ppdb_tracks_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_tracks" ADD CONSTRAINT "ppdb_tracks_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "ppdb_periods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_applicants" ADD CONSTRAINT "ppdb_applicants_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_applicants" ADD CONSTRAINT "ppdb_applicants_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "ppdb_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_applicants" ADD CONSTRAINT "ppdb_applicants_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "ppdb_tracks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_applicants" ADD CONSTRAINT "ppdb_applicants_major_id_fkey" FOREIGN KEY ("major_id") REFERENCES "majors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_applicants" ADD CONSTRAINT "ppdb_applicants_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_applicants" ADD CONSTRAINT "ppdb_applicants_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppdb_applicants" ADD CONSTRAINT "ppdb_applicants_converted_student_id_fkey" FOREIGN KEY ("converted_student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;
