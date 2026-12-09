# 0004 · Shared institution databases, separate admin portal, and onboarding governance

**Status** · Accepted, 9 December 2026.

## Context

School Manager must allow platform administrators to create institutions dynamically, support users who hold different roles across multiple institutions, and preserve a clear separation between platform administration and institution governance. Because the codebase is open source, frontend route obscurity provides no security boundary, while browser origin separation and server-side audience isolation remain valuable.

## Decision

1. **One shared database per service boundary.** Keep separate PostgreSQL databases for `services/identity` and the future `services/school-core`, as established in [Decision 0001](0001-service-boundaries.md). Within each service, store all institutions in a single shared database scoped by `institution_id` rather than provisioning one database per institution.
2. **Separate platform administration web app.** Build `apps/admin/` for System Administrators and `apps/web/` for regular users and Institution Administrators. Share UI primitives, localization bundles, and API clients through internal workspace packages under `packages/`. Enforce separate session audiences and cookies on the server (`platform_admin` vs `user_portal` vs `mobile`).
3. **Strict platform vs institution governance.** System Administrators manage institutions, platform accounts, platform roles, and `institution_admin` appointments (bootstrap/governance). Institution Administrators manage memberships and roles up to `institution_admin` inside their own institution without browsing global platform users. Any registered account may select an active institution from the public directory and request membership with a target role (`student`, `teacher`, or `institution_admin`), receiving zero institution permissions until approved by an authorized reviewer (`institution_admin` for institution roles; an existing `institution_admin` or `system_admin` for `institution_admin`).
4. **Identity persistence stack.** Implement `services/identity` persistence with Drizzle ORM, `pg`, and explicit SQL migrations, consistent with [Decision 0002](0002-open-source-distribution.md).

## Alternatives considered

- **Database-per-institution or schema-per-institution:** Simplifies single-institution restore and physical isolation, but complicates dynamic institution creation, connection pooling, migrations across tenants, and cross-institution account queries.
- **Single integrated web app with lazy-loaded admin routes:** Reduces the number of frontend deployables, but shares browser origin and XSS blast radius between regular users and platform administrators and makes network-level admin isolation harder.
- **Superadmin managing all internal institution roles directly:** Speeds up early demos, but undermines institutional autonomy defined in [Decision 0003](0003-identity-ownership-and-pilot.md).

## Consequences

- Cross-institution isolation relies on strict server-side authorization, composite/unique database constraints, and automated cross-institution denial tests (with PostgreSQL Row-Level Security to be evaluated when `services/school-core` lands).
- Single-institution point-in-time restore is more complex than with dedicated per-institution databases; this trade-off is tracked in [known structural limitations](../development/known-limitations.md).
- `apps/admin/`, `apps/web/`, and `apps/mobile/` share the same versioned OpenAPI contract under `contracts/identity/`, while `apps/admin/` remains web-only.
- Platform and institution provisioning flows must enforce anti-lockout invariants (such as preventing removal or suspension of the last active System Administrator) and record administrative mutations in an audit log.
