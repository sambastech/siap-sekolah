-- AlterTable
ALTER TABLE "academic_report_cards" ADD COLUMN     "cocurricular" TEXT;

-- CreateTable
CREATE TABLE "academic_extracurriculars" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "coach_name" TEXT,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "academic_extracurriculars_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_extracurricular_members" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "extracurricular_id" UUID NOT NULL,
    "term_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "predicate" TEXT,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "academic_extracurricular_members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "academic_extracurriculars_school_id_name_key" ON "academic_extracurriculars"("school_id", "name");

-- CreateIndex
CREATE INDEX "academic_extracurricular_members_school_id_term_id_student__idx" ON "academic_extracurricular_members"("school_id", "term_id", "student_id");

-- CreateIndex
CREATE UNIQUE INDEX "academic_extracurricular_members_extracurricular_id_term_id_key" ON "academic_extracurricular_members"("extracurricular_id", "term_id", "student_id");

-- AddForeignKey
ALTER TABLE "academic_extracurriculars" ADD CONSTRAINT "academic_extracurriculars_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_extracurricular_members" ADD CONSTRAINT "academic_extracurricular_members_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_extracurricular_members" ADD CONSTRAINT "academic_extracurricular_members_extracurricular_id_fkey" FOREIGN KEY ("extracurricular_id") REFERENCES "academic_extracurriculars"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_extracurricular_members" ADD CONSTRAINT "academic_extracurricular_members_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_extracurricular_members" ADD CONSTRAINT "academic_extracurricular_members_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

