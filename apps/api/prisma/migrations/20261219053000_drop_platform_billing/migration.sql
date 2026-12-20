-- Drop unused SaaS platform billing tables (SchoolSubscription is retained for per-school module access)
DROP TABLE IF EXISTS "platform_payments";
DROP TABLE IF EXISTS "platform_invoice_items";
DROP TABLE IF EXISTS "platform_invoices";
DROP TYPE IF EXISTS "PlatformPaymentMethod";

