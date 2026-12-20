-- Enable PostgreSQL Row-Level Security (FORCE RLS) across all tenant tables
-- and create minimal SECURITY DEFINER lookup helpers for pre-session auth resolution.

CREATE OR REPLACE FUNCTION app_current_school_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.school_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

-- Pre-auth / login lookup helpers (read-only, tightly scoped to single token/user lookup).
-- Allows `sessions`, `student_sessions`, `school_users`, and `student_accounts` to keep
-- FORCE ROW LEVEL SECURITY active without chicken-and-egg lockouts on central/localhost dev.
CREATE OR REPLACE FUNCTION app_lookup_session_school(p_token_hash text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT school_id FROM sessions WHERE token_hash = p_token_hash LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION app_lookup_student_session_school(p_token_hash text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT school_id FROM student_sessions WHERE token_hash = p_token_hash LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION app_lookup_user_first_school(p_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT school_id
  FROM school_users
  WHERE user_id = p_user_id AND status = 'ACTIVE'
  ORDER BY created_at ASC
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION app_lookup_user_schools(p_user_id uuid)
RETURNS TABLE(school_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT school_id
  FROM school_users
  WHERE user_id = p_user_id AND status = 'ACTIVE';
$$;

CREATE OR REPLACE FUNCTION app_lookup_student_schools(p_identifier text)
RETURNS TABLE(school_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT sa.school_id
  FROM student_accounts sa
  JOIN students st ON st.id = sa.student_id
  JOIN schools sc ON sc.id = sa.school_id
  WHERE sa.status = 'ACTIVE'
    AND sc.status = 'ACTIVE'
    AND st.status IN ('ACTIVE', 'GRADUATED')
    AND (st.nisn = p_identifier OR st.nis = p_identifier);
$$;

-- Apply FORCE ROW LEVEL SECURITY to every table in public schema carrying a school_id column
-- (excluding global platform/SaaS tables managed directly by Super Admin).
DO $$
DECLARE
  r RECORD;
  global_saas_tables CONSTANT text[] := ARRAY[
    'signups',
    'saas_subscriptions',
    'saas_invoices',
    'saas_payment_events',
    'wa_outbox',
    'saas_audit_logs'
  ];
BEGIN
  FOR r IN
    SELECT DISTINCT c.table_name
    FROM information_schema.columns c
    JOIN information_schema.tables t
      ON t.table_schema = c.table_schema AND t.table_name = c.table_name
    WHERE c.table_schema = 'public'
      AND c.column_name = 'school_id'
      AND t.table_type = 'BASE TABLE'
      AND NOT (c.table_name = ANY(global_saas_tables))
    ORDER BY c.table_name
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', r.table_name);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', r.table_name);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', r.table_name);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I FOR ALL USING (school_id = app_current_school_id()) WITH CHECK (school_id = app_current_school_id())',
      r.table_name
    );
  END LOOP;
END $$;

-- Join table role_permissions has no direct school_id column; isolate via parent roles.school_id.
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON role_permissions;
CREATE POLICY tenant_isolation ON role_permissions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM roles r
      WHERE r.id = role_permissions.role_id AND r.school_id = app_current_school_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM roles r
      WHERE r.id = role_permissions.role_id AND r.school_id = app_current_school_id()
    )
  );

-- Ensure non-superuser runtime role siap_app (if present) has full DML & helper EXECUTE grants.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'siap_app') THEN
    GRANT USAGE ON SCHEMA public TO siap_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO siap_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO siap_app;
    GRANT EXECUTE ON FUNCTION app_current_school_id() TO siap_app;
    GRANT EXECUTE ON FUNCTION app_lookup_session_school(text) TO siap_app;
    GRANT EXECUTE ON FUNCTION app_lookup_student_session_school(text) TO siap_app;
    GRANT EXECUTE ON FUNCTION app_lookup_user_first_school(uuid) TO siap_app;
    GRANT EXECUTE ON FUNCTION app_lookup_user_schools(uuid) TO siap_app;
    GRANT EXECUTE ON FUNCTION app_lookup_student_schools(text) TO siap_app;
  END IF;
END $$;
