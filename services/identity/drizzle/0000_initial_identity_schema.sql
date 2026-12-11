CREATE TABLE IF NOT EXISTS "accounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" text NOT NULL,
  "email_normalized" text NOT NULL,
  "display_name" text NOT NULL,
  "password_hash" text,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "is_dev_fixture" boolean DEFAULT false NOT NULL,
  "fixture_batch_id" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "accounts_status_check" CHECK ("status" IN ('ACTIVE', 'SUSPENDED'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "accounts_email_normalized_uidx" ON "accounts" ("email_normalized");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "institutions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "is_dev_fixture" boolean DEFAULT false NOT NULL,
  "fixture_batch_id" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "institutions_status_check" CHECK ("status" IN ('ACTIVE', 'SUSPENDED'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "institutions_slug_uidx" ON "institutions" ("slug");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "memberships" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "institution_id" uuid NOT NULL REFERENCES "institutions"("id") ON DELETE CASCADE,
  "local_alias" text,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "is_dev_fixture" boolean DEFAULT false NOT NULL,
  "fixture_batch_id" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "memberships_status_check" CHECK ("status" IN ('ACTIVE', 'SUSPENDED'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "memberships_account_institution_uidx" ON "memberships" ("account_id", "institution_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "memberships_institution_idx" ON "memberships" ("institution_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "platform_role_assignments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "role_key" text NOT NULL,
  "is_dev_fixture" boolean DEFAULT false NOT NULL,
  "fixture_batch_id" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "platform_role_assignments_role_check" CHECK ("role_key" IN ('system_admin'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "platform_role_assignments_account_role_uidx" ON "platform_role_assignments" ("account_id", "role_key");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "institution_role_assignments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "membership_id" uuid NOT NULL REFERENCES "memberships"("id") ON DELETE CASCADE,
  "role_key" text NOT NULL,
  "is_dev_fixture" boolean DEFAULT false NOT NULL,
  "fixture_batch_id" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "institution_role_assignments_role_check" CHECK ("role_key" IN ('institution_admin', 'teacher', 'student'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "institution_role_assignments_membership_role_uidx" ON "institution_role_assignments" ("membership_id", "role_key");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "membership_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "institution_id" uuid NOT NULL REFERENCES "institutions"("id") ON DELETE CASCADE,
  "requested_role_key" text NOT NULL,
  "local_alias" text,
  "note" text,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "reviewed_by_account_id" uuid REFERENCES "accounts"("id") ON DELETE SET NULL,
  "reviewed_at" timestamp with time zone,
  "rejection_reason" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "membership_requests_role_check" CHECK ("requested_role_key" IN ('institution_admin', 'teacher', 'student')),
  CONSTRAINT "membership_requests_status_check" CHECK ("status" IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "membership_requests_unique_pending_uidx"
  ON "membership_requests" ("account_id", "institution_id", "requested_role_key")
  WHERE "status" = 'PENDING';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "membership_requests_institution_status_idx" ON "membership_requests" ("institution_id", "status");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "token_hash" text NOT NULL,
  "audience" text NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "revoked_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "sessions_audience_check" CHECK ("audience" IN ('user_portal', 'platform_admin', 'mobile'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "sessions_token_hash_uidx" ON "sessions" ("token_hash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sessions_account_idx" ON "sessions" ("account_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "fixture_batches" (
  "batch_id" text PRIMARY KEY NOT NULL,
  "version" text NOT NULL,
  "seeded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "actor_account_id" uuid REFERENCES "accounts"("id") ON DELETE SET NULL,
  "scope" text NOT NULL,
  "institution_id" uuid REFERENCES "institutions"("id") ON DELETE SET NULL,
  "action" text NOT NULL,
  "target_type" text NOT NULL,
  "target_id" text NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "audit_logs_scope_check" CHECK ("scope" IN ('platform', 'institution'))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_logs_scope_created_idx" ON "audit_logs" ("scope", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_logs_institution_created_idx" ON "audit_logs" ("institution_id", "created_at");
