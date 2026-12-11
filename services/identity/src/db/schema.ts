import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED';
export type InstitutionStatus = 'ACTIVE' | 'SUSPENDED';
export type MembershipStatus = 'ACTIVE' | 'SUSPENDED';
export type PlatformRoleKey = 'system_admin';
export type InstitutionRoleKey = 'institution_admin' | 'teacher' | 'student';
export type MembershipRequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';
export type SessionAudience = 'user_portal' | 'platform_admin' | 'mobile';
export type AuditScope = 'platform' | 'institution';

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: text('email').notNull(),
    emailNormalized: text('email_normalized').notNull(),
    displayName: text('display_name').notNull(),
    passwordHash: text('password_hash'),
    status: text('status').$type<AccountStatus>().notNull().default('ACTIVE'),
    isDevFixture: boolean('is_dev_fixture').notNull().default(false),
    fixtureBatchId: text('fixture_batch_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('accounts_email_normalized_uidx').on(table.emailNormalized),
    check('accounts_status_check', sql`${table.status} IN ('ACTIVE', 'SUSPENDED')`),
  ],
);

export const institutions = pgTable(
  'institutions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    status: text('status')
      .$type<InstitutionStatus>()
      .notNull()
      .default('ACTIVE'),
    isDevFixture: boolean('is_dev_fixture').notNull().default(false),
    fixtureBatchId: text('fixture_batch_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('institutions_slug_uidx').on(table.slug),
    check(
      'institutions_status_check',
      sql`${table.status} IN ('ACTIVE', 'SUSPENDED')`,
    ),
  ],
);

export const memberships = pgTable(
  'memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    localAlias: text('local_alias'),
    status: text('status')
      .$type<MembershipStatus>()
      .notNull()
      .default('ACTIVE'),
    isDevFixture: boolean('is_dev_fixture').notNull().default(false),
    fixtureBatchId: text('fixture_batch_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('memberships_account_institution_uidx').on(
      table.accountId,
      table.institutionId,
    ),
    index('memberships_institution_idx').on(table.institutionId),
    check(
      'memberships_status_check',
      sql`${table.status} IN ('ACTIVE', 'SUSPENDED')`,
    ),
  ],
);

export const platformRoleAssignments = pgTable(
  'platform_role_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    roleKey: text('role_key').$type<PlatformRoleKey>().notNull(),
    isDevFixture: boolean('is_dev_fixture').notNull().default(false),
    fixtureBatchId: text('fixture_batch_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('platform_role_assignments_account_role_uidx').on(
      table.accountId,
      table.roleKey,
    ),
    check(
      'platform_role_assignments_role_check',
      sql`${table.roleKey} IN ('system_admin')`,
    ),
  ],
);

export const institutionRoleAssignments = pgTable(
  'institution_role_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    membershipId: uuid('membership_id')
      .notNull()
      .references(() => memberships.id, { onDelete: 'cascade' }),
    roleKey: text('role_key').$type<InstitutionRoleKey>().notNull(),
    isDevFixture: boolean('is_dev_fixture').notNull().default(false),
    fixtureBatchId: text('fixture_batch_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('institution_role_assignments_membership_role_uidx').on(
      table.membershipId,
      table.roleKey,
    ),
    check(
      'institution_role_assignments_role_check',
      sql`${table.roleKey} IN ('institution_admin', 'teacher', 'student')`,
    ),
  ],
);

export const membershipRequests = pgTable(
  'membership_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    requestedRoleKey: text('requested_role_key')
      .$type<InstitutionRoleKey>()
      .notNull(),
    localAlias: text('local_alias'),
    note: text('note'),
    status: text('status')
      .$type<MembershipRequestStatus>()
      .notNull()
      .default('PENDING'),
    reviewedByAccountId: uuid('reviewed_by_account_id').references(
      () => accounts.id,
      { onDelete: 'set null' },
    ),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    rejectionReason: text('rejection_reason'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('membership_requests_unique_pending_uidx')
      .on(table.accountId, table.institutionId, table.requestedRoleKey)
      .where(sql`${table.status} = 'PENDING'`),
    index('membership_requests_institution_status_idx').on(
      table.institutionId,
      table.status,
    ),
    check(
      'membership_requests_role_check',
      sql`${table.requestedRoleKey} IN ('institution_admin', 'teacher', 'student')`,
    ),
    check(
      'membership_requests_status_check',
      sql`${table.status} IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')`,
    ),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    audience: text('audience').$type<SessionAudience>().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('sessions_token_hash_uidx').on(table.tokenHash),
    index('sessions_account_idx').on(table.accountId),
    check(
      'sessions_audience_check',
      sql`${table.audience} IN ('user_portal', 'platform_admin', 'mobile')`,
    ),
  ],
);

export const fixtureBatches = pgTable('fixture_batches', {
  batchId: text('batch_id').primaryKey(),
  version: text('version').notNull(),
  seededAt: timestamp('seeded_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorAccountId: uuid('actor_account_id').references(() => accounts.id, {
      onDelete: 'set null',
    }),
    scope: text('scope').$type<AuditScope>().notNull(),
    institutionId: uuid('institution_id').references(() => institutions.id, {
      onDelete: 'set null',
    }),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('audit_logs_scope_created_idx').on(table.scope, table.createdAt),
    index('audit_logs_institution_created_idx').on(
      table.institutionId,
      table.createdAt,
    ),
    check('audit_logs_scope_check', sql`${table.scope} IN ('platform', 'institution')`),
  ],
);

export const identitySchema = {
  accounts,
  institutions,
  memberships,
  platformRoleAssignments,
  institutionRoleAssignments,
  membershipRequests,
  sessions,
  fixtureBatches,
  auditLogs,
};
