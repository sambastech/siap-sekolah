-- CreateEnum
CREATE TYPE "LetterPriority" AS ENUM ('NORMAL', 'URGENT', 'VERY_URGENT');

-- CreateEnum
CREATE TYPE "LetterSecurity" AS ENUM ('PUBLIC', 'LIMITED', 'CONFIDENTIAL');

-- CreateEnum
CREATE TYPE "IncomingLetterStatus" AS ENUM ('OPEN', 'DONE');

-- CreateEnum
CREATE TYPE "DispositionStatus" AS ENUM ('PENDING', 'READ', 'DONE');

-- CreateEnum
CREATE TYPE "OutgoingLetterStatus" AS ENUM ('ISSUED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "LetterAudience" AS ENUM ('NONE', 'STUDENT', 'TEACHER');

-- CreateTable
CREATE TABLE "letter_classifications" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "letter_classifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incoming_letters" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "agenda_seq" INTEGER NOT NULL,
    "agenda_year" INTEGER NOT NULL,
    "received_on" DATE NOT NULL,
    "letter_number" TEXT NOT NULL,
    "letter_date" DATE,
    "sender" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "summary" TEXT,
    "classification_id" UUID,
    "priority" "LetterPriority" NOT NULL DEFAULT 'NORMAL',
    "security" "LetterSecurity" NOT NULL DEFAULT 'PUBLIC',
    "status" "IncomingLetterStatus" NOT NULL DEFAULT 'OPEN',
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "incoming_letters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "letter_dispositions" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "letter_id" UUID NOT NULL,
    "parent_id" UUID,
    "from_school_user_id" UUID NOT NULL,
    "to_school_user_id" UUID NOT NULL,
    "instruction" TEXT NOT NULL,
    "due_on" DATE,
    "status" "DispositionStatus" NOT NULL DEFAULT 'PENDING',
    "response" TEXT,
    "read_at" TIMESTAMPTZ(3),
    "done_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "letter_dispositions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outgoing_letters" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "classification_id" UUID,
    "template_id" UUID,
    "letter_date" DATE NOT NULL,
    "recipient" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "attachment_note" TEXT,
    "body" TEXT,
    "security" "LetterSecurity" NOT NULL DEFAULT 'PUBLIC',
    "status" "OutgoingLetterStatus" NOT NULL DEFAULT 'ISSUED',
    "cancel_reason" TEXT,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "outgoing_letters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "letter_files" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "incoming_letter_id" UUID,
    "outgoing_letter_id" UUID,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "stored_name" TEXT NOT NULL,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "letter_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "letter_templates" (
    "id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "audience" "LetterAudience" NOT NULL DEFAULT 'NONE',
    "classification_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "letter_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "letter_classifications_school_id_code_key" ON "letter_classifications"("school_id", "code");

-- CreateIndex
CREATE INDEX "incoming_letters_school_id_received_on_idx" ON "incoming_letters"("school_id", "received_on");

-- CreateIndex
CREATE UNIQUE INDEX "incoming_letters_school_id_agenda_year_agenda_seq_key" ON "incoming_letters"("school_id", "agenda_year", "agenda_seq");

-- CreateIndex
CREATE INDEX "letter_dispositions_school_id_to_school_user_id_status_idx" ON "letter_dispositions"("school_id", "to_school_user_id", "status");

-- CreateIndex
CREATE INDEX "letter_dispositions_letter_id_idx" ON "letter_dispositions"("letter_id");

-- CreateIndex
CREATE INDEX "outgoing_letters_school_id_letter_date_idx" ON "outgoing_letters"("school_id", "letter_date");

-- CreateIndex
CREATE UNIQUE INDEX "outgoing_letters_school_id_number_key" ON "outgoing_letters"("school_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "outgoing_letters_school_id_year_seq_key" ON "outgoing_letters"("school_id", "year", "seq");

-- CreateIndex
CREATE INDEX "letter_files_incoming_letter_id_idx" ON "letter_files"("incoming_letter_id");

-- CreateIndex
CREATE INDEX "letter_files_outgoing_letter_id_idx" ON "letter_files"("outgoing_letter_id");

-- CreateIndex
CREATE UNIQUE INDEX "letter_templates_school_id_name_key" ON "letter_templates"("school_id", "name");

-- AddForeignKey
ALTER TABLE "letter_classifications" ADD CONSTRAINT "letter_classifications_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incoming_letters" ADD CONSTRAINT "incoming_letters_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incoming_letters" ADD CONSTRAINT "incoming_letters_classification_id_fkey" FOREIGN KEY ("classification_id") REFERENCES "letter_classifications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "letter_dispositions" ADD CONSTRAINT "letter_dispositions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "letter_dispositions" ADD CONSTRAINT "letter_dispositions_letter_id_fkey" FOREIGN KEY ("letter_id") REFERENCES "incoming_letters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outgoing_letters" ADD CONSTRAINT "outgoing_letters_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outgoing_letters" ADD CONSTRAINT "outgoing_letters_classification_id_fkey" FOREIGN KEY ("classification_id") REFERENCES "letter_classifications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outgoing_letters" ADD CONSTRAINT "outgoing_letters_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "letter_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "letter_files" ADD CONSTRAINT "letter_files_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "letter_files" ADD CONSTRAINT "letter_files_incoming_letter_id_fkey" FOREIGN KEY ("incoming_letter_id") REFERENCES "incoming_letters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "letter_files" ADD CONSTRAINT "letter_files_outgoing_letter_id_fkey" FOREIGN KEY ("outgoing_letter_id") REFERENCES "outgoing_letters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "letter_templates" ADD CONSTRAINT "letter_templates_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "letter_templates" ADD CONSTRAINT "letter_templates_classification_id_fkey" FOREIGN KEY ("classification_id") REFERENCES "letter_classifications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

