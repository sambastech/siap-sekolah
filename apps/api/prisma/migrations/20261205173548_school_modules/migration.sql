-- CreateEnum
CREATE TYPE "EntryStatus" AS ENUM ('VALID', 'VOID');

-- CreateEnum
CREATE TYPE "EmployeeCategory" AS ENUM ('TEACHER', 'STAFF');

-- CreateEnum
CREATE TYPE "HrisAssignmentType" AS ENUM ('HOMEROOM', 'DUTY', 'OTHER');

-- CreateEnum
CREATE TYPE "HrisAssignmentStatus" AS ENUM ('ACTIVE', 'ENDED');

-- CreateEnum
CREATE TYPE "DisciplineSeverity" AS ENUM ('LIGHT', 'MEDIUM', 'HEAVY');

-- CreateEnum
CREATE TYPE "LibraryLoanStatus" AS ENUM ('BORROWED', 'RETURNED', 'LOST');

-- CreateEnum
CREATE TYPE "LibraryBorrowerType" AS ENUM ('STUDENT', 'TEACHER');

-- CreateEnum
CREATE TYPE "GuestVisitSource" AS ENUM ('DESK', 'SELF');

-- CreateEnum
CREATE TYPE "InventoryCondition" AS ENUM ('GOOD', 'MINOR_DAMAGE', 'MAJOR_DAMAGE');

-- CreateEnum
CREATE TYPE "InventoryItemStatus" AS ENUM ('ACTIVE', 'DISPOSED');

-- CreateEnum
CREATE TYPE "InventoryLogType" AS ENUM ('CREATE', 'UPDATE', 'MOVE', 'CONDITION', 'DISPOSE');

-- CreateEnum
CREATE TYPE "PublishStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateTable
CREATE TABLE "employee_profiles" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "category" "EmployeeCategory" NOT NULL DEFAULT 'TEACHER',
    "position" TEXT,
    "birth_place" TEXT,
    "birth_date" DATE,
    "join_date" DATE,
    "last_education" TEXT,
    "address" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "employee_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hris_assignments" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "type" "HrisAssignmentType" NOT NULL,
    "classroom_id" UUID,
    "weekday" INTEGER,
    "title" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "status" "HrisAssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "note" TEXT,
    "created_by" UUID NOT NULL,
    "ended_by" UUID,
    "ended_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "hris_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discipline_rules" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "severity" "DisciplineSeverity" NOT NULL,
    "points" INTEGER NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "discipline_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discipline_records" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "rule_id" UUID NOT NULL,
    "academic_year_id" UUID,
    "classroom_id" UUID,
    "rule_name" TEXT NOT NULL,
    "severity" "DisciplineSeverity" NOT NULL,
    "points" INTEGER NOT NULL,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,
    "location" TEXT,
    "description" TEXT,
    "reported_by" UUID NOT NULL,
    "status" "EntryStatus" NOT NULL DEFAULT 'VALID',
    "void_reason" TEXT,
    "voided_by" UUID,
    "voided_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "discipline_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discipline_notes" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "note" TEXT,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discipline_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_books" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT,
    "publisher" TEXT,
    "publish_year" INTEGER,
    "isbn" TEXT,
    "category" TEXT,
    "shelf" TEXT,
    "copies" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_loans" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "book_id" UUID NOT NULL,
    "borrower_type" "LibraryBorrowerType" NOT NULL,
    "student_id" UUID,
    "teacher_id" UUID,
    "borrowed_at" TIMESTAMPTZ(3) NOT NULL,
    "due_date" DATE NOT NULL,
    "returned_at" TIMESTAMPTZ(3),
    "status" "LibraryLoanStatus" NOT NULL DEFAULT 'BORROWED',
    "late_days" INTEGER NOT NULL DEFAULT 0,
    "fine" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "note" TEXT,
    "recorded_by" UUID NOT NULL,
    "returned_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "library_loans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guest_visits" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "institution" TEXT,
    "phone" TEXT,
    "purpose" TEXT NOT NULL,
    "meet_with" TEXT,
    "teacher_id" UUID,
    "visitor_count" INTEGER NOT NULL DEFAULT 1,
    "arrived_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "left_at" TIMESTAMPTZ(3),
    "source" "GuestVisitSource" NOT NULL DEFAULT 'DESK',
    "recorded_by" UUID,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "guest_visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_locations" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "inventory_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_items" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "location_id" UUID,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit" TEXT NOT NULL DEFAULT 'unit',
    "condition" "InventoryCondition" NOT NULL DEFAULT 'GOOD',
    "acquired_at" DATE,
    "acquisition_cost" DECIMAL(14,2),
    "funding_source" TEXT,
    "note" TEXT,
    "status" "InventoryItemStatus" NOT NULL DEFAULT 'ACTIVE',
    "disposed_at" TIMESTAMPTZ(3),
    "disposal_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_item_logs" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "type" "InventoryLogType" NOT NULL,
    "from_value" TEXT,
    "to_value" TEXT,
    "note" TEXT,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_item_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evoting_elections" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "PublishStatus" NOT NULL DEFAULT 'DRAFT',
    "grade_level_ids" UUID[] DEFAULT ARRAY[]::UUID[],
    "show_result_to_voters" BOOLEAN NOT NULL DEFAULT false,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "evoting_elections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evoting_candidates" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "election_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "student_id" UUID,
    "vision" TEXT,
    "mission" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "evoting_candidates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evoting_ballots" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "election_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "voted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evoting_ballots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evoting_votes" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "election_id" UUID NOT NULL,
    "candidate_id" UUID NOT NULL,

    CONSTRAINT "evoting_votes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_subjects" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "group" TEXT,
    "kkm" INTEGER NOT NULL DEFAULT 75,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "academic_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_class_subjects" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "classroom_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "teacher_id" UUID,
    "kkm" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "academic_class_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_grades" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "class_subject_id" UUID NOT NULL,
    "term_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "knowledge" DECIMAL(5,2),
    "skill" DECIMAL(5,2),
    "description" TEXT,
    "updated_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "academic_grades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_report_cards" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "classroom_id" UUID NOT NULL,
    "term_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "homeroom_note" TEXT,
    "status" "PublishStatus" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMPTZ(3),
    "published_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "academic_report_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cbt_questions" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "subject" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "answer_index" INTEGER NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cbt_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cbt_exams" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "classroom_ids" UUID[] DEFAULT ARRAY[]::UUID[],
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "shuffle_questions" BOOLEAN NOT NULL DEFAULT true,
    "shuffle_options" BOOLEAN NOT NULL DEFAULT false,
    "show_score" BOOLEAN NOT NULL DEFAULT true,
    "status" "PublishStatus" NOT NULL DEFAULT 'DRAFT',
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cbt_exams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cbt_exam_questions" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "cbt_exam_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cbt_attempts" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadline_at" TIMESTAMPTZ(3) NOT NULL,
    "submitted_at" TIMESTAMPTZ(3),
    "layout" JSONB NOT NULL,
    "answers" JSONB NOT NULL DEFAULT '{}',
    "score" DECIMAL(6,2),
    "correct_count" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cbt_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "employee_profiles_teacher_id_key" ON "employee_profiles"("teacher_id");

-- CreateIndex
CREATE INDEX "employee_profiles_school_id_category_idx" ON "employee_profiles"("school_id", "category");

-- CreateIndex
CREATE INDEX "hris_assignments_school_id_type_status_idx" ON "hris_assignments"("school_id", "type", "status");

-- CreateIndex
CREATE INDEX "hris_assignments_school_id_teacher_id_idx" ON "hris_assignments"("school_id", "teacher_id");

-- CreateIndex
CREATE INDEX "hris_assignments_school_id_classroom_id_idx" ON "hris_assignments"("school_id", "classroom_id");

-- CreateIndex
CREATE UNIQUE INDEX "discipline_rules_school_id_name_key" ON "discipline_rules"("school_id", "name");

-- CreateIndex
CREATE INDEX "discipline_records_school_id_student_id_occurred_at_idx" ON "discipline_records"("school_id", "student_id", "occurred_at");

-- CreateIndex
CREATE INDEX "discipline_records_school_id_occurred_at_idx" ON "discipline_records"("school_id", "occurred_at");

-- CreateIndex
CREATE INDEX "discipline_records_school_id_academic_year_id_status_idx" ON "discipline_records"("school_id", "academic_year_id", "status");

-- CreateIndex
CREATE INDEX "discipline_notes_school_id_student_id_created_at_idx" ON "discipline_notes"("school_id", "student_id", "created_at");

-- CreateIndex
CREATE INDEX "library_books_school_id_title_idx" ON "library_books"("school_id", "title");

-- CreateIndex
CREATE UNIQUE INDEX "library_books_school_id_code_key" ON "library_books"("school_id", "code");

-- CreateIndex
CREATE INDEX "library_loans_school_id_status_due_date_idx" ON "library_loans"("school_id", "status", "due_date");

-- CreateIndex
CREATE INDEX "library_loans_school_id_student_id_status_idx" ON "library_loans"("school_id", "student_id", "status");

-- CreateIndex
CREATE INDEX "library_loans_school_id_teacher_id_status_idx" ON "library_loans"("school_id", "teacher_id", "status");

-- CreateIndex
CREATE INDEX "library_loans_school_id_book_id_status_idx" ON "library_loans"("school_id", "book_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "library_loans_school_id_number_key" ON "library_loans"("school_id", "number");

-- CreateIndex
CREATE INDEX "guest_visits_school_id_arrived_at_idx" ON "guest_visits"("school_id", "arrived_at");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_locations_school_id_name_key" ON "inventory_locations"("school_id", "name");

-- CreateIndex
CREATE INDEX "inventory_items_school_id_location_id_idx" ON "inventory_items"("school_id", "location_id");

-- CreateIndex
CREATE INDEX "inventory_items_school_id_status_idx" ON "inventory_items"("school_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_items_school_id_code_key" ON "inventory_items"("school_id", "code");

-- CreateIndex
CREATE INDEX "inventory_item_logs_school_id_item_id_created_at_idx" ON "inventory_item_logs"("school_id", "item_id", "created_at");

-- CreateIndex
CREATE INDEX "evoting_elections_school_id_starts_at_idx" ON "evoting_elections"("school_id", "starts_at");

-- CreateIndex
CREATE UNIQUE INDEX "evoting_candidates_election_id_number_key" ON "evoting_candidates"("election_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "evoting_ballots_election_id_student_id_key" ON "evoting_ballots"("election_id", "student_id");

-- CreateIndex
CREATE INDEX "evoting_votes_election_id_candidate_id_idx" ON "evoting_votes"("election_id", "candidate_id");

-- CreateIndex
CREATE UNIQUE INDEX "academic_subjects_school_id_code_key" ON "academic_subjects"("school_id", "code");

-- CreateIndex
CREATE INDEX "academic_class_subjects_school_id_teacher_id_idx" ON "academic_class_subjects"("school_id", "teacher_id");

-- CreateIndex
CREATE UNIQUE INDEX "academic_class_subjects_classroom_id_subject_id_key" ON "academic_class_subjects"("classroom_id", "subject_id");

-- CreateIndex
CREATE INDEX "academic_grades_school_id_student_id_term_id_idx" ON "academic_grades"("school_id", "student_id", "term_id");

-- CreateIndex
CREATE UNIQUE INDEX "academic_grades_class_subject_id_term_id_student_id_key" ON "academic_grades"("class_subject_id", "term_id", "student_id");

-- CreateIndex
CREATE INDEX "academic_report_cards_school_id_classroom_id_term_id_idx" ON "academic_report_cards"("school_id", "classroom_id", "term_id");

-- CreateIndex
CREATE UNIQUE INDEX "academic_report_cards_term_id_student_id_key" ON "academic_report_cards"("term_id", "student_id");

-- CreateIndex
CREATE INDEX "cbt_questions_school_id_subject_idx" ON "cbt_questions"("school_id", "subject");

-- CreateIndex
CREATE INDEX "cbt_exams_school_id_starts_at_idx" ON "cbt_exams"("school_id", "starts_at");

-- CreateIndex
CREATE UNIQUE INDEX "cbt_exam_questions_exam_id_question_id_key" ON "cbt_exam_questions"("exam_id", "question_id");

-- CreateIndex
CREATE INDEX "cbt_attempts_school_id_student_id_idx" ON "cbt_attempts"("school_id", "student_id");

-- CreateIndex
CREATE UNIQUE INDEX "cbt_attempts_exam_id_student_id_key" ON "cbt_attempts"("exam_id", "student_id");

-- AddForeignKey
ALTER TABLE "employee_profiles" ADD CONSTRAINT "employee_profiles_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_profiles" ADD CONSTRAINT "employee_profiles_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hris_assignments" ADD CONSTRAINT "hris_assignments_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hris_assignments" ADD CONSTRAINT "hris_assignments_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hris_assignments" ADD CONSTRAINT "hris_assignments_classroom_id_fkey" FOREIGN KEY ("classroom_id") REFERENCES "classrooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discipline_rules" ADD CONSTRAINT "discipline_rules_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discipline_records" ADD CONSTRAINT "discipline_records_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discipline_records" ADD CONSTRAINT "discipline_records_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discipline_records" ADD CONSTRAINT "discipline_records_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "discipline_rules"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discipline_notes" ADD CONSTRAINT "discipline_notes_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discipline_notes" ADD CONSTRAINT "discipline_notes_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_books" ADD CONSTRAINT "library_books_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_loans" ADD CONSTRAINT "library_loans_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_loans" ADD CONSTRAINT "library_loans_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "library_books"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_loans" ADD CONSTRAINT "library_loans_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_loans" ADD CONSTRAINT "library_loans_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_visits" ADD CONSTRAINT "guest_visits_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_visits" ADD CONSTRAINT "guest_visits_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_locations" ADD CONSTRAINT "inventory_locations_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "inventory_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_item_logs" ADD CONSTRAINT "inventory_item_logs_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_item_logs" ADD CONSTRAINT "inventory_item_logs_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "inventory_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_elections" ADD CONSTRAINT "evoting_elections_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_candidates" ADD CONSTRAINT "evoting_candidates_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_candidates" ADD CONSTRAINT "evoting_candidates_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "evoting_elections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_candidates" ADD CONSTRAINT "evoting_candidates_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_ballots" ADD CONSTRAINT "evoting_ballots_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_ballots" ADD CONSTRAINT "evoting_ballots_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "evoting_elections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_ballots" ADD CONSTRAINT "evoting_ballots_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_votes" ADD CONSTRAINT "evoting_votes_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_votes" ADD CONSTRAINT "evoting_votes_election_id_fkey" FOREIGN KEY ("election_id") REFERENCES "evoting_elections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evoting_votes" ADD CONSTRAINT "evoting_votes_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "evoting_candidates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_subjects" ADD CONSTRAINT "academic_subjects_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_class_subjects" ADD CONSTRAINT "academic_class_subjects_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_class_subjects" ADD CONSTRAINT "academic_class_subjects_classroom_id_fkey" FOREIGN KEY ("classroom_id") REFERENCES "classrooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_class_subjects" ADD CONSTRAINT "academic_class_subjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "academic_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_class_subjects" ADD CONSTRAINT "academic_class_subjects_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_grades" ADD CONSTRAINT "academic_grades_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_grades" ADD CONSTRAINT "academic_grades_class_subject_id_fkey" FOREIGN KEY ("class_subject_id") REFERENCES "academic_class_subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_grades" ADD CONSTRAINT "academic_grades_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_grades" ADD CONSTRAINT "academic_grades_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_report_cards" ADD CONSTRAINT "academic_report_cards_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_report_cards" ADD CONSTRAINT "academic_report_cards_classroom_id_fkey" FOREIGN KEY ("classroom_id") REFERENCES "classrooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_report_cards" ADD CONSTRAINT "academic_report_cards_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_report_cards" ADD CONSTRAINT "academic_report_cards_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cbt_questions" ADD CONSTRAINT "cbt_questions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cbt_exams" ADD CONSTRAINT "cbt_exams_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cbt_exam_questions" ADD CONSTRAINT "cbt_exam_questions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cbt_exam_questions" ADD CONSTRAINT "cbt_exam_questions_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "cbt_exams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cbt_exam_questions" ADD CONSTRAINT "cbt_exam_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "cbt_questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cbt_attempts" ADD CONSTRAINT "cbt_attempts_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cbt_attempts" ADD CONSTRAINT "cbt_attempts_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "cbt_exams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cbt_attempts" ADD CONSTRAINT "cbt_attempts_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
