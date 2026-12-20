-- Global SaaS & Super Admin Control Plane tables (no tenant RLS on global SaaS tables)

CREATE TYPE "SuperAdminStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "OrganizationMemberRole" AS ENUM ('OWNER', 'VIEWER');
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'YEARLY');
CREATE TYPE "SignupStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "SaasSubscriptionStatus" AS ENUM ('TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED');
CREATE TYPE "SaasInvoiceStatus" AS ENUM ('DRAFT', 'UNPAID', 'PAID', 'VOID', 'EXPIRED');
CREATE TYPE "WaOutboxStatus" AS ENUM ('PENDING', 'SENDING', 'SENT', 'FAILED');

CREATE TABLE "super_admins" (
  "id" UUID NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "totp_secret_enc" TEXT NOT NULL,
  "totp_enabled" BOOLEAN NOT NULL DEFAULT true,
  "status" "SuperAdminStatus" NOT NULL DEFAULT 'ACTIVE',
  "last_login_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "super_admins_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "super_admins_email_key" ON "super_admins"("email");

CREATE TABLE "super_admin_sessions" (
  "id" UUID NOT NULL,
  "super_admin_id" UUID NOT NULL,
  "token_hash" TEXT NOT NULL,
  "ip" TEXT,
  "user_agent" TEXT,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "super_admin_sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "super_admin_sessions_super_admin_id_fkey" FOREIGN KEY ("super_admin_id") REFERENCES "super_admins"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "super_admin_sessions_token_hash_key" ON "super_admin_sessions"("token_hash");
CREATE INDEX "super_admin_sessions_super_admin_id_idx" ON "super_admin_sessions"("super_admin_id");
CREATE INDEX "super_admin_sessions_expires_at_idx" ON "super_admin_sessions"("expires_at");

CREATE TABLE "organizations" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "pic_name" TEXT,
  "pic_phone" TEXT,
  "pic_email" TEXT,
  "status" "SchoolStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "organizations_slug_key" ON "organizations"("slug");

CREATE TABLE "organization_members" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" "OrganizationMemberRole" NOT NULL DEFAULT 'VIEWER',
  "status" "MembershipStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organization_members_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "organization_members_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "organization_members_organization_id_user_id_key" ON "organization_members"("organization_id", "user_id");
CREATE INDEX "organization_members_user_id_idx" ON "organization_members"("user_id");

-- Add SaaS & domain tracking columns to existing schools, sessions, and school_subscriptions
ALTER TABLE "schools"
  ADD COLUMN "custom_domain_registrar" TEXT,
  ADD COLUMN "custom_domain_expires_at" TIMESTAMPTZ(3),
  ADD COLUMN "custom_domain_managed_by_sa" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "organization_id" UUID,
  ADD COLUMN "pic_name" TEXT,
  ADD COLUMN "pic_phone" TEXT,
  ADD COLUMN "pic_email" TEXT,
  ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "schools_organization_id_idx" ON "schools"("organization_id");
ALTER TABLE "schools"
  ADD CONSTRAINT "schools_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "school_subscriptions"
  ADD COLUMN "override_mode" TEXT;

ALTER TABLE "sessions"
  ADD COLUMN "impersonated_by_super_admin_id" UUID,
  ADD COLUMN "impersonation_expires_at" TIMESTAMPTZ(3);
ALTER TABLE "sessions"
  ADD CONSTRAINT "sessions_impersonated_by_super_admin_id_fkey" FOREIGN KEY ("impersonated_by_super_admin_id") REFERENCES "super_admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "plans" (
  "id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "monthly_price" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "yearly_price" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "max_students" INTEGER,
  "included_modules" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "allow_custom_domain" BOOLEAN NOT NULL DEFAULT false,
  "trial_days" INTEGER NOT NULL DEFAULT 14,
  "is_public" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "plans_code_key" ON "plans"("code");

CREATE TABLE "signups" (
  "id" UUID NOT NULL,
  "school_name" TEXT NOT NULL,
  "npsn" TEXT,
  "institution_type" TEXT NOT NULL DEFAULT 'sma',
  "desired_slug" TEXT NOT NULL,
  "desired_custom_domain" TEXT,
  "need_domain_assistance" BOOLEAN NOT NULL DEFAULT false,
  "city" TEXT,
  "address" TEXT,
  "pic_name" TEXT NOT NULL,
  "pic_email" TEXT NOT NULL,
  "pic_phone" TEXT NOT NULL,
  "plan_id" UUID,
  "billing_cycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
  "notes" TEXT,
  "status" "SignupStatus" NOT NULL DEFAULT 'PENDING',
  "rejection_reason" TEXT,
  "approved_school_id" UUID,
  "reviewed_by_sa_id" UUID,
  "reviewed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "signups_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "signups_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "signups_approved_school_id_fkey" FOREIGN KEY ("approved_school_id") REFERENCES "schools"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "signups_reviewed_by_sa_id_fkey" FOREIGN KEY ("reviewed_by_sa_id") REFERENCES "super_admins"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "signups_status_created_at_idx" ON "signups"("status", "created_at");
CREATE INDEX "signups_desired_slug_idx" ON "signups"("desired_slug");

CREATE TABLE "saas_subscriptions" (
  "id" UUID NOT NULL,
  "school_id" UUID NOT NULL,
  "plan_id" UUID NOT NULL,
  "status" "SaasSubscriptionStatus" NOT NULL DEFAULT 'TRIAL',
  "billing_cycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
  "price_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "max_students_override" INTEGER,
  "trial_ends_at" TIMESTAMPTZ(3),
  "current_period_start" TIMESTAMPTZ(3) NOT NULL,
  "current_period_end" TIMESTAMPTZ(3) NOT NULL,
  "grace_days" INTEGER NOT NULL DEFAULT 7,
  "auto_suspend" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "saas_subscriptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "saas_subscriptions_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "saas_subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "saas_subscriptions_school_id_key" ON "saas_subscriptions"("school_id");
CREATE INDEX "saas_subscriptions_status_current_period_end_idx" ON "saas_subscriptions"("status", "current_period_end");

CREATE TABLE "saas_invoices" (
  "id" UUID NOT NULL,
  "invoice_number" TEXT NOT NULL,
  "school_id" UUID NOT NULL,
  "subscription_id" UUID,
  "period_start" TIMESTAMPTZ(3) NOT NULL,
  "period_end" TIMESTAMPTZ(3) NOT NULL,
  "subtotal" DECIMAL(14,2) NOT NULL,
  "ppn_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "ppn_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "total_amount" DECIMAL(14,2) NOT NULL,
  "status" "SaasInvoiceStatus" NOT NULL DEFAULT 'UNPAID',
  "due_date" TIMESTAMPTZ(3) NOT NULL,
  "paid_at" TIMESTAMPTZ(3),
  "payment_method" TEXT,
  "payment_proof_path" TEXT,
  "payment_notes" TEXT,
  "marked_paid_by_sa_id" UUID,
  "payment_provider" TEXT NOT NULL DEFAULT 'MANUAL',
  "external_payment_id" TEXT,
  "payment_url" TEXT,
  "idempotency_key" TEXT NOT NULL,
  "raw_webhook_payload" JSONB,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "saas_invoices_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "saas_invoices_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "saas_invoices_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "saas_subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "saas_invoices_marked_paid_by_sa_id_fkey" FOREIGN KEY ("marked_paid_by_sa_id") REFERENCES "super_admins"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "saas_invoices_invoice_number_key" ON "saas_invoices"("invoice_number");
CREATE UNIQUE INDEX "saas_invoices_idempotency_key_key" ON "saas_invoices"("idempotency_key");
CREATE INDEX "saas_invoices_school_id_status_idx" ON "saas_invoices"("school_id", "status");
CREATE INDEX "saas_invoices_status_due_date_idx" ON "saas_invoices"("status", "due_date");

CREATE TABLE "saas_payment_events" (
  "id" UUID NOT NULL,
  "provider" TEXT NOT NULL,
  "external_event_id" TEXT NOT NULL,
  "invoice_id" UUID,
  "event_type" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "processed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "saas_payment_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "saas_payment_events_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "saas_invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "saas_payment_events_external_event_id_key" ON "saas_payment_events"("external_event_id");
CREATE INDEX "saas_payment_events_invoice_id_idx" ON "saas_payment_events"("invoice_id");

CREATE TABLE "wa_templates" (
  "id" UUID NOT NULL,
  "key" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "body_template" TEXT NOT NULL,
  "variables" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "wa_templates_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "wa_templates_key_key" ON "wa_templates"("key");

CREATE TABLE "wa_outbox" (
  "id" UUID NOT NULL,
  "school_id" UUID,
  "phone" TEXT NOT NULL,
  "template_key" TEXT,
  "payload_text" TEXT NOT NULL,
  "status" "WaOutboxStatus" NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "max_attempts" INTEGER NOT NULL DEFAULT 5,
  "next_retry_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_error" TEXT,
  "provider_message_id" TEXT,
  "sent_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "wa_outbox_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "wa_outbox_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "wa_outbox_status_next_retry_at_idx" ON "wa_outbox"("status", "next_retry_at");
CREATE INDEX "wa_outbox_school_id_created_at_idx" ON "wa_outbox"("school_id", "created_at");

CREATE TABLE "app_settings" (
  "key" TEXT NOT NULL,
  "value" JSONB NOT NULL,
  "updated_by_sa_id" UUID,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "app_settings_pkey" PRIMARY KEY ("key"),
  CONSTRAINT "app_settings_updated_by_sa_id_fkey" FOREIGN KEY ("updated_by_sa_id") REFERENCES "super_admins"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "saas_audit_logs" (
  "id" UUID NOT NULL,
  "super_admin_id" UUID,
  "school_id" UUID,
  "action" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entity_id" TEXT,
  "before" JSONB,
  "after" JSONB,
  "ip" TEXT,
  "user_agent" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "saas_audit_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "saas_audit_logs_super_admin_id_fkey" FOREIGN KEY ("super_admin_id") REFERENCES "super_admins"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "saas_audit_logs_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "saas_audit_logs_created_at_idx" ON "saas_audit_logs"("created_at");
CREATE INDEX "saas_audit_logs_super_admin_id_created_at_idx" ON "saas_audit_logs"("super_admin_id", "created_at");
CREATE INDEX "saas_audit_logs_school_id_created_at_idx" ON "saas_audit_logs"("school_id", "created_at");
CREATE INDEX "saas_audit_logs_action_idx" ON "saas_audit_logs"("action");

-- Grant runtime role siap_app DML permissions on all new global SaaS tables
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'siap_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO siap_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO siap_app;
  END IF;
END $$;
