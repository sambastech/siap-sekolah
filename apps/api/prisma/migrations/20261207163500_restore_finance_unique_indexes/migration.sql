-- Restore custom PostgreSQL NULLS NOT DISTINCT unique indexes accidentally dropped by 20261129172301_add_student_portal_accounts
CREATE UNIQUE INDEX IF NOT EXISTS "fee_rules_unique_combo"
  ON "fee_rules" ("school_id", "fee_type_id", "academic_year_id", "classroom_id", "grade_level_id", "major_id")
  NULLS NOT DISTINCT;

CREATE UNIQUE INDEX IF NOT EXISTS "student_discounts_unique_combo"
  ON "student_discounts" ("school_id", "student_id", "discount_id", "fee_type_id", "academic_year_id")
  NULLS NOT DISTINCT;

