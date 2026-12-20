-- AlterTable: add optional classroom_id to fee_rules for per-classroom tariffs
ALTER TABLE "fee_rules" ADD COLUMN "classroom_id" UUID;

-- AddForeignKey
ALTER TABLE "fee_rules" ADD CONSTRAINT "fee_rules_classroom_id_fkey"
  FOREIGN KEY ("classroom_id") REFERENCES "classrooms"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Index for classroom lookup
CREATE INDEX "fee_rules_school_id_classroom_id_idx" ON "fee_rules"("school_id", "classroom_id");

-- Recreate NULLS NOT DISTINCT unique index including classroom_id
DROP INDEX IF EXISTS "fee_rules_unique_combo";
CREATE UNIQUE INDEX "fee_rules_unique_combo"
  ON "fee_rules" ("school_id", "fee_type_id", "academic_year_id", "classroom_id", "grade_level_id", "major_id")
  NULLS NOT DISTINCT;
