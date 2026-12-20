-- Composite indexes recommended by db-query-auditor (prefix school_id)
CREATE INDEX IF NOT EXISTS "invoices_school_id_status_due_date_idx"
  ON "invoices"("school_id", "status", "due_date");

CREATE INDEX IF NOT EXISTS "invoices_school_id_issue_date_created_at_idx"
  ON "invoices"("school_id", "issue_date", "created_at");

CREATE INDEX IF NOT EXISTS "enrollments_school_id_academic_year_id_status_idx"
  ON "enrollments"("school_id", "academic_year_id", "status");

CREATE INDEX IF NOT EXISTS "blog_posts_school_id_status_is_pinned_published_at_idx"
  ON "blog_posts"("school_id", "status", "is_pinned", "published_at");

CREATE INDEX IF NOT EXISTS "payments_school_id_status_paid_at_idx"
  ON "payments"("school_id", "status", "paid_at");
