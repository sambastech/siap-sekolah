-- CreateTable
CREATE TABLE "habit_journals" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "habits" JSONB NOT NULL DEFAULT '{}',
    "wake_time" TEXT,
    "sleep_time" TEXT,
    "note" TEXT,
    "teacher_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "habit_journals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "habit_journals_school_id_date_idx" ON "habit_journals"("school_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "habit_journals_student_id_date_key" ON "habit_journals"("student_id", "date");

-- AddForeignKey
ALTER TABLE "habit_journals" ADD CONSTRAINT "habit_journals_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "habit_journals" ADD CONSTRAINT "habit_journals_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

