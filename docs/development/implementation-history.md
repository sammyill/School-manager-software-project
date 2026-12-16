# Implementation history

**Scope** · Chronological summary of completed milestones and landed capabilities. Git history remains the authoritative commit log; this file provides a quick reference for developers and AI agents.
**Last aligned** · 16 December 2026.

## 2026-12-16 · Identity Pilot — Milestone 4 (Android Kotlin Multiplatform client & library guidelines)

- **Components:** `apps/mobile/` (`shared` KMP + `androidApp` Compose Material 3), `docs/architecture/engineering-guidelines.md`
- **Decisions applied:** [ADR 0002](../decisions/0002-open-source-distribution.md), [ADR 0003](../decisions/0003-identity-ownership-and-pilot.md), [ADR 0004](../decisions/0004-shared-institution-database-and-admin-portal.md)
- **Delivered:**
  - Documented the cross-stack "buy complexity, own simplicity" library philosophy in `docs/architecture/engineering-guidelines.md` (no CSS-in-JS, no Redux, future Tailwind CSS direction after visual review, manual DI and flat structure on KMP).
  - `apps/mobile/shared` (KMP `androidTarget` + `jvm`, ready for iOS): `@Serializable` DTOs aligned to `contracts/identity/openapi.yaml` (`v0.2.0`), Ktor `IdentityApiClient` using `Bearer` opaque session tokens (`clientType = "mobile"`), symmetrical Italian/English `MobileStrings` covering all 22 OpenAPI error codes + `NETWORK_ERROR`, `IdentityStateHolder` (`StateFlow`), and common KMP unit tests (`MobileStringsTest`, `IdentityApiClientTest`, `IdentityStateHolderTest`).
  - `apps/mobile/androidApp` (Jetpack Compose Material 3): `AndroidKeystoreTokenStore` encrypting opaque tokens with AES-256-GCM in `AndroidKeyStore`, manual DI (`AppContainer`), debug-only cleartext network security config for `10.0.2.2`/`localhost`, sign-in & open self-registration, institution switcher with proper ITS names/aliases/roles/permissions (plus read-only platform-role notice for `system_admin`), public ITS directory & membership request submission/cancellation, and runtime IT/EN toggle.
  - Verified with Gradle `:shared:jvmTest` and `:androidApp:assembleDebug`.

## 2026-12-15 · Identity Pilot — Milestone 3 (Shared packages, `apps/admin`, and `apps/web` in IT/EN)

- **Components:** `packages/i18n/`, `packages/api-client/`, `packages/ui/`, `apps/admin/`, `apps/web/`
- **Decisions applied:** [ADR 0002](../decisions/0002-open-source-distribution.md), [ADR 0003](../decisions/0003-identity-ownership-and-pilot.md), [ADR 0004](../decisions/0004-shared-institution-database-and-admin-portal.md)
- **Delivered:**
  - `@school-manager/i18n`: symmetrical Italian (`it`) and English (`en`) translation bundles covering UI copy, role/status labels, and all 22 OpenAPI error codes + `NETWORK_ERROR`, with React `I18nProvider`/`useI18n` and parity unit tests.
  - `@school-manager/api-client`: typed HTTP client aligned to `contracts/identity/openapi.yaml` (`v0.2.0`), automatic `x-session-portal` header + `credentials: 'include'` for dual-portal localhost coexistence, structured `IdentityApiError` parsing, and unit tests.
  - `@school-manager/ui`: shared accessible React UI primitives and portal-themed CSS design system (distinct visual themes for `apps/web` and `apps/admin`).
  - `apps/admin` (`:5174`, `platform_admin` audience): dedicated System Admin sign-in, ITS institution management & Institution Admin appointments/revocations, platform account & `system_admin` management, `institution_admin` request reviews, and filterable audit logs.
  - `apps/web` (`:5173`, `user_portal` audience): sign-in & open self-registration, zero-permission empty state, institution switcher with proper ITS names/aliases/roles/permissions, public ITS directory & membership request submission/cancellation, and conditional Institution Administration panel (member management & request approvals).
  - Vitest + Testing Library component tests for both web portals, full workspace `build`/`typecheck`/`test` green.

## 2026-12-14 · Identity Pilot — Milestone 2 (Governance, onboarding, requests & audit log APIs)

- **Components:** `services/identity/`, `contracts/identity/openapi.yaml` (`0.2.0`)
- **Decisions applied:** [ADR 0003](../decisions/0003-identity-ownership-and-pilot.md), [ADR 0004](../decisions/0004-shared-institution-database-and-admin-portal.md)
- **Delivered:**
  - Open self-registration (`POST /api/v1/auth/register`) creating zero-permission accounts, public active institution directory (`GET /api/v1/institutions/public`), and user membership request workflows (`GET/POST/DELETE /api/v1/me/membership-requests`) with duplicate pending request prevention.
  - Institution Admin endpoints (`/api/v1/institutions/:institutionId/members`, `/membership-requests`) enforcing strict institution scoping, anti-enumeration (exact-email association without cross-institution exposure or password overwrite), and `LAST_INSTITUTION_ADMIN_GUARD`.
  - Platform Admin endpoints (`/api/v1/platform/institutions`, `/accounts`, `/platform-roles/system_admin`, `/institutions/:id/admins`, `/membership-requests`, `/audit-logs`) restricted to `platform_admin` sessions + `system_admin` role, enforcing Option A scope separation (`INSTITUTION_SCOPE_REQUIRED` for non-`institution_admin` requests), `LAST_SYSTEM_ADMIN_GUARD`, and transactional audit logging.
  - Updated `contracts/identity/openapi.yaml` (`0.2.0`) and added PostgreSQL 18 integration tests covering end-to-end onboarding, cross-institution denial, audience isolation, anti-enumeration, and anti-lockout invariants.

## 2026-12-11 · Identity Pilot — Milestone 1 (Identity foundation, DB schema, auth & fixture guard)

- **Components:** Root monorepo (`pnpm` workspaces), `services/identity/`, `contracts/identity/openapi.yaml`
- **Key commits:** `d5f877d`, `d8dafb1`
- **Decisions applied:** [ADR 0001](../decisions/0001-service-boundaries.md), [ADR 0002](../decisions/0002-open-source-distribution.md), [ADR 0003](../decisions/0003-identity-ownership-and-pilot.md), [ADR 0004](../decisions/0004-shared-institution-database-and-admin-portal.md)
- **Delivered:**
  - Monorepo workspace configuration (`pnpm@12.29.0`, TypeScript strict base config, `.gitignore`).
  - `services/identity` (NestJS + Drizzle ORM + `pg`) with explicit SQL migration `0000_initial_identity_schema.sql` covering all nine identity tables (`accounts`, `institutions`, `memberships`, `platform_role_assignments`, `institution_role_assignments`, `membership_requests`, `sessions`, `fixture_batches`, `audit_logs`).
  - Strict runtime configuration parser, versioned RBAC catalog (`system_admin`, `institution_admin`, `teacher`, `student`), and Node `crypto.scrypt` password hashing.
  - Idempotent development fixture seeder (**ITS Smart Academy**, **ITS Turismo Marche**, six fictional accounts) and fail-closed startup guard rejecting fixture mode, fixture records (including partial database copies via reserved UUID prefix `00000000-0000-4000-8f00-...`), or unverifiable databases outside `development`/`test`.
  - Opaque database-backed session authentication with strict audience isolation (`user_portal` via `sm_session`, `platform_admin` via `sm_admin_session`, `mobile` via `Bearer`), logout revocation, `GET /api/v1/health`, `GET /api/v1/me`, `GET /api/v1/me/memberships/:institutionId`, and `GET /api/v1/platform/session`.
  - Initial `contracts/identity/openapi.yaml` plus unit tests (8/8) and PostgreSQL 18 integration tests (4/4).
