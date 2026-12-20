-- CreateTable
CREATE TABLE "student_profiles" (
    "student_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "nik" TEXT,
    "family_card_no" TEXT,
    "birth_place" TEXT,
    "religion" TEXT,
    "address" TEXT,
    "rt" TEXT,
    "rw" TEXT,
    "hamlet" TEXT,
    "village" TEXT,
    "district" TEXT,
    "regency" TEXT,
    "province" TEXT,
    "postal_code" TEXT,
    "living_with" TEXT,
    "transport" TEXT,
    "phone" TEXT,
    "child_order" INTEGER,
    "siblings" INTEGER,
    "height_cm" INTEGER,
    "weight_kg" INTEGER,
    "kip_number" TEXT,
    "previous_school" TEXT,
    "father_name" TEXT,
    "father_nik" TEXT,
    "father_education" TEXT,
    "father_job" TEXT,
    "father_income" TEXT,
    "mother_name" TEXT,
    "mother_nik" TEXT,
    "mother_education" TEXT,
    "mother_job" TEXT,
    "mother_income" TEXT,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "student_profiles_pkey" PRIMARY KEY ("student_id")
);

-- CreateIndex
CREATE INDEX "student_profiles_school_id_idx" ON "student_profiles"("school_id");

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

