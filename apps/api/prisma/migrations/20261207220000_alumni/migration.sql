-- CreateEnum
CREATE TYPE "AlumniActivity" AS ENUM ('WORKING', 'STUDYING', 'ENTREPRENEUR', 'SEEKING', 'OTHER');

-- CreateEnum
CREATE TYPE "AlumniRequestKind" AS ENUM ('LEGALIZATION', 'GRADUATION_LETTER', 'OTHER');

-- CreateEnum
CREATE TYPE "AlumniRequestStatus" AS ENUM ('SUBMITTED', 'PROCESSING', 'READY', 'DONE', 'REJECTED');

-- CreateTable
CREATE TABLE "alumni_tracers" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "activity" "AlumniActivity" NOT NULL,
    "institution" TEXT,
    "position" TEXT,
    "relevant" BOOLEAN,
    "phone" TEXT,
    "email" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "alumni_tracers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alumni_requests" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "kind" "AlumniRequestKind" NOT NULL,
    "copies" INTEGER NOT NULL DEFAULT 1,
    "purpose" TEXT NOT NULL,
    "status" "AlumniRequestStatus" NOT NULL DEFAULT 'SUBMITTED',
    "staff_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "alumni_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "alumni_tracers_student_id_key" ON "alumni_tracers"("student_id");

-- CreateIndex
CREATE INDEX "alumni_tracers_school_id_activity_idx" ON "alumni_tracers"("school_id", "activity");

-- CreateIndex
CREATE INDEX "alumni_requests_school_id_status_idx" ON "alumni_requests"("school_id", "status");

-- CreateIndex
CREATE INDEX "alumni_requests_student_id_idx" ON "alumni_requests"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "alumni_requests_school_id_code_key" ON "alumni_requests"("school_id", "code");

-- AddForeignKey
ALTER TABLE "alumni_tracers" ADD CONSTRAINT "alumni_tracers_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alumni_tracers" ADD CONSTRAINT "alumni_tracers_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alumni_requests" ADD CONSTRAINT "alumni_requests_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alumni_requests" ADD CONSTRAINT "alumni_requests_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

