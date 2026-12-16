# Identity pilot implementation plan

**Status** · Approved — Milestones 1–4 complete and verified (local pilot ready for visual review; Milestone 5 live security review pending, 16 December 2026).

## Outcome and scope

Deliver the identity foundation across NestJS (`services/identity`), two React web portals (`apps/web` and `apps/admin`) sharing internal workspace packages (`packages/*`), and an Android Kotlin Multiplatform app (`apps/mobile`).

- **Regular users (`apps/web`, `apps/mobile`):** Sign in, self-register with zero initial permissions, browse the public list of active institutions, submit membership requests for any role (`student`, `teacher`, `institution_admin`) in one or more institutions, track pending requests, select an approved institution, and view their roles and local display alias.
- **Institution Administrators (`apps/web`):** Within their own institution(s), list institution members, add or link users by exact email (without enumerating global accounts), assign or revoke institution roles up to `institution_admin`, and approve or reject pending membership requests.
- **System Administrators (`apps/admin`, web-only):** Sign in through the dedicated platform admin portal, create and manage institutions, create and manage platform accounts, manage platform roles (`system_admin`), appoint or revoke `institution_admin` roles (including approving pending `institution_admin` requests), and review audit logs.
- **Localization:** Italian (`it`) and English (`en`) across all user-facing UI, role labels, empty states, and API error messages. Code, comments, identifiers, docs, and API error codes use English.

Event management starts in the following release. [Product requirements](../../product/requirements.md) · [Decision 0003](../../decisions/0003-identity-ownership-and-pilot.md) · [Decision 0004](../../decisions/0004-shared-institution-database-and-admin-portal.md)

## Technical stack and monorepo layout

Manage JavaScript/TypeScript workspaces with **pnpm** on Node 24:

| Path | Stack & Responsibility |
| --- | --- |
| `services/identity/` | NestJS (TypeScript), **Drizzle ORM + `pg` + explicit SQL migrations**, PostgreSQL 18. |
| `contracts/identity/openapi.yaml` | Versioned OpenAPI HTTP contract shared across all clients. |
| `packages/api-client/` | Typed HTTP client, DTOs, and structured API error handling. |
| `packages/i18n/` | Shared Italian/English translation resources and error-code mapping. |
| `packages/ui/` | Shared accessible UI primitives (forms, tables, badges, language switcher). |
| `apps/web/` | React + Vite web app for regular users and Institution Administrators (dev port `5173`). |
| `apps/admin/` | React + Vite web portal dedicated to System Administrators (dev port `5174`). |
| `apps/mobile/` | Kotlin Multiplatform project starting with Android, consuming the same OpenAPI contract. |

All required runtime dependencies must comply with [Decision 0002](../../decisions/0002-open-source-distribution.md).

## Account, membership, and request data model

Use one PostgreSQL database for `services/identity` with `institution_id`-scoped tables (and a separate shared database for `services/school-core` in the next release). [Data and reliability](../../architecture/data-and-reliability.md) · [Decision 0004](../../decisions/0004-shared-institution-database-and-admin-portal.md)

| Table | Purpose & key invariants |
| --- | --- |
| `accounts` | Stable global identity (`id`, unique case-insensitive `email`, `display_name`, nullable `password_hash`, `status`: `ACTIVE`/`SUSPENDED`, fixture markers). |
| `institutions` | Organization registry (`id`, unique `slug`, `name`, `status`: `ACTIVE`/`SUSPENDED`, fixture markers). |
| `memberships` | Approved link between one account and one institution (`id`, `account_id`, `institution_id`, optional `local_alias`, `status`: `ACTIVE`/`SUSPENDED`, fixture markers). Unique `(account_id, institution_id)`. Display aliases never grant access. |
| `platform_role_assignments` | Platform-scoped roles assigned to an account (`account_id`, `role_key`, fixture markers). Physically separated from institution roles. |
| `institution_role_assignments` | Institution-scoped roles assigned to a membership (`membership_id`, `role_key`, fixture markers). Unique `(membership_id, role_key)`. |
| `membership_requests` | Pending/historical join or role elevation requests (`id`, `account_id`, `institution_id`, `requested_role_key`, optional `local_alias`, optional `note`, `status`: `PENDING`/`APPROVED`/`REJECTED`/`CANCELLED`, `reviewed_by_account_id`, `reviewed_at`, `rejection_reason`). Partial unique index blocks duplicate `PENDING` requests for the same `(account_id, institution_id, requested_role_key)`. |
| `sessions` | Server-side opaque sessions (`id`, `account_id`, unique `token_hash`, `audience`: `user_portal`/`platform_admin`/`mobile`, `expires_at`, `revoked_at`, `last_seen_at`). |
| `fixture_batches` | Batch-level provenance marker (`batch_id`, `version`, `seeded_at`) for development seeding and production startup guards. |
| `audit_logs` | Immutable record of platform and institution administrative mutations (`actor_account_id`, `scope`, `institution_id`, `action`, `target_type`, `target_id`, `metadata`, `created_at`). |

## Proposed RBAC

Role definitions and permission keys live in a versioned server-side catalog. Permissions are always enforced on the server against the authenticated session and target institution.

| Role | Scope | Pilot permissions & behavior |
| --- | --- | --- |
| `system_admin` | Platform | Authenticate in `apps/admin` (`platform_admin` audience). Manage institutions, platform accounts, `system_admin` role assignments, `institution_admin` appointments/approvals, and platform audit logs. Receives no automatic institution membership. |
| `institution_admin` | One institution | Read own membership, list members of their institution, add/link users by exact email (immediate association in pilot; see [known limitations](../known-limitations.md)), assign/revoke institution roles (`student`, `teacher`, `institution_admin`), and approve/reject pending requests for their institution. |
| `teacher` | One institution | Read own membership and roles in that institution; submit membership requests for other institutions/roles. Lesson permissions enter with `services/school-core`. |
| `student` | One institution | Read own membership and roles in that institution; submit membership requests for other institutions/roles. Course participation enters in a later release. |

### Governance and safety invariants

- **Strict separation of scopes:** System Administrators do not manage internal `teacher`/`student` memberships directly; if a person needs institution access, they hold an explicit institution membership (or separate account).
- **Zero-permission self-registration:** A newly self-registered user has an `ACTIVE` account with zero memberships and zero institution permissions until an authorized reviewer approves a membership request (or an administrator adds them).
- **Approval matrix:** `student` and `teacher` requests are approved/rejected by an `institution_admin` of that institution. `institution_admin` requests are approved/rejected by an existing `institution_admin` of that institution or by a `system_admin` (supporting initial institution bootstrap).
- **Anti-enumeration:** Institution endpoints never expose the global user list or reveal which other institutions an existing account belongs to.
- **Anti-lockout:** Reject any mutation that would leave the platform with zero active `system_admin` accounts. Guard against removing the last active `institution_admin` of an active institution unless performed by a `system_admin`.

## Session and authentication architecture

- Store sessions server-side in PostgreSQL using SHA-256 hashes of high-entropy opaque tokens so revocation is immediate and the session model aligns directly with [identity and security](../../architecture/identity-and-security.md#authentication).
- Enforce **audience isolation**:
  - `apps/web` uses an `HttpOnly`, `SameSite=Lax` cookie (`sm_session`, `audience = user_portal`).
  - `apps/admin` uses a distinct cookie (`sm_admin_session`, `audience = platform_admin`), issued only to accounts holding an active `system_admin` role.
  - `apps/mobile` uses `Authorization: Bearer <opaque-token>` (`audience = mobile`).
  - `/api/v1/platform/*` accepts only `platform_admin` sessions. `/api/v1/me/*` and `/api/v1/institutions/*` accept `user_portal` or `mobile` sessions.
- Hash pilot passwords with strong salted hashing (`node:crypto` `scrypt` or `argon2id`). Distinguish fixture credentials (blocked unless `APP_ENV=development` and `ENABLE_DEV_FIXTURES=true`) from non-fixture pilot accounts.

## Development fixture design

Use **ITS Smart Academy** and **ITS Turismo Marche** as local fixture institution labels with fictional accounts and synthetic relationships. Provide a memorable standardized password through the local developer configuration.

| Fixture | ITS Smart Academy | ITS Turismo Marche | Platform |
| --- | --- | --- | --- |
| System administrator | — | — | `system_admin` |
| Smart administrator | `institution_admin` | — | — |
| Tourism administrator | — | `institution_admin` | — |
| Cross-institution member | `teacher` | `student` | — |
| Smart student | `student` | — | — |
| Tourism student | — | `student` | — |

### Fixture provenance and production startup guard

- Local dev launcher sets `APP_ENV=development` and `ENABLE_DEV_FIXTURES=true`. Missing or invalid `APP_ENV` fails startup immediately.
- Seeding runs idempotently against a separate local database and preserves developer-created records across restarts.
- Mark fixture records with three independent layers of evidence:
  1. `fixture_batches` table record.
  2. `is_dev_fixture = true` and `fixture_batch_id` columns on fixture rows.
  3. Reserved deterministic fixture UUID prefix (`00000000-0000-4000-8f00-...`) so even a partial database copy without `fixture_batches` is caught.
- Before accepting HTTP traffic, validate runtime config and query the database:
  - Outside `development` (and `test`), fail startup if `ENABLE_DEV_FIXTURES=true`, if any fixture evidence exists in the database, or if the database check cannot complete.
  - Disabling fixture mode disables login for all fixture-marked accounts even in development.

## API contract outline

All routes live under `/api/v1` and are documented in `contracts/identity/openapi.yaml` using stable English error codes:

- **Auth & public directory:** `POST /auth/login` (with audience/portal context), `POST /auth/admin/login`, `POST /auth/register`, `POST /auth/logout`, `GET /institutions/public`.
- **Authenticated user (`/me`):** `GET /me` (account, platform roles, approved memberships + roles + local aliases), `GET /me/memberships/:institutionId`, `GET /me/membership-requests`, `POST /me/membership-requests`, `DELETE /me/membership-requests/:requestId`.
- **Institution Admin (`/institutions/:institutionId`):** `GET /members`, `POST /members` (add/link by exact email + initial role up to `institution_admin`), `PATCH /members/:membershipId` (update local alias/status/roles), `GET /membership-requests`, `POST /membership-requests/:requestId/approve`, `POST /membership-requests/:requestId/reject`.
- **Platform Admin (`/platform`, `platform_admin` audience only):** `GET/POST /institutions`, `PATCH /institutions/:id`, `GET/POST /accounts`, `PATCH /accounts/:id`, `PUT/DELETE /accounts/:id/platform-roles/system_admin`, `POST/DELETE /institutions/:id/admins`, `GET /membership-requests?role=institution_admin`, `POST /membership-requests/:requestId/approve|reject`, `GET /audit-logs`.

## Implementation sequence

1. **Milestone 1 — Monorepo, Identity DB, Auth & Fixture Guard.**
   Set up `pnpm` workspaces, `services/identity` (NestJS + Drizzle ORM + `pg` + SQL migrations), schema migrations, idempotent dev seeding (2 ITS + 6 accounts), fail-closed startup guard, opaque session auth (`user_portal`, `platform_admin`, `mobile`), `GET /me`, initial `contracts/identity/openapi.yaml`, and integration tests against PostgreSQL.
2. **Milestone 2 — Governance & Onboarding APIs (Server-first).**
   Implement Platform Admin endpoints (`/platform/*`), Institution Admin endpoints (`/institutions/:institutionId/*`), self-registration (`/auth/register`), public active institutions list, and membership request/approval workflows with audit logging. Add integration tests for cross-institution denial, anti-enumeration, anti-lockout, and audience separation.
3. **Milestone 3 — Shared Packages, `apps/admin`, and `apps/web` (IT/EN).**
   Build `packages/api-client`, `packages/i18n`, and `packages/ui`. Build `apps/admin` (System Admin portal) and `apps/web` (sign-in, self-registration, pending requests, institution switcher, role viewer, Institution Admin management). Verify full IT/EN localization and end-to-end flows.
4. **Milestone 4 — Android Kotlin Multiplatform Client (`apps/mobile`).**
   Build the Android KMP app against the exact same OpenAPI contract: sign-in, self-registration, institution selection, pending requests, role visibility, and IT/EN localization.
5. **Milestone 5 — Readiness for real users (separate security review).**
   Review and implement WebAuthn passkeys, opaque tokens bound with DPoP, Android Keystore + OAuth PKCE, email verification, user-consent invitation acceptance, school code policy, account recovery, and live administrator CLI provisioning. [Identity and security](../../architecture/identity-and-security.md)

## Acceptance checks

- The cross-institution member signs in once and sees `teacher` in ITS Smart Academy and `student` in ITS Turismo Marche, with distinct local aliases where configured.
- The Smart student sees only their own institution; direct requests for another institution's details or admin routes are rejected on the server.
- The System Administrator signs in on `apps/admin`, manages institutions, accounts, and `institution_admin` appointments, and receives no automatic institution membership; a `user_portal` session cannot access `/api/v1/platform/*`.
- An Institution Administrator manages members and approves `student`/`teacher`/`institution_admin` requests strictly inside their own institution and cannot enumerate accounts belonging to other institutions.
- A self-registered user starts with zero institution permissions, picks one or more active institutions from the public list, submits role requests, and gains the requested role only after authorized approval.
- Default development launch seeds two institutions and six fictional accounts idempotently; turning fixture mode off disables fixture login.
- Non-development startup refuses to start with fixture mode enabled, with fixture rows in the database (including a partial fixture copy without `fixture_batches`), or when the database cannot be verified.
- `apps/web`, `apps/admin`, and `apps/mobile` display all labels, empty states, and API error messages in both Italian and English.
