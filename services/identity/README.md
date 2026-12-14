# Identity Service (`services/identity`)

NestJS identity service backed by PostgreSQL and Drizzle ORM with explicit SQL migrations. Owns accounts, institution registry, memberships, role assignments, membership requests, opaque sessions, development fixtures, and audit logs.

- **Contract:** [contracts/identity/openapi.yaml](../../contracts/identity/openapi.yaml) (`v0.2.0` — Auth, Self-Registration, Public ITS Directory, Membership Requests, Institution Admin, Platform Admin, and Audit Logs)
- **Architecture:** [Identity and security](../../docs/architecture/identity-and-security.md) · [Engineering guidelines](../../docs/architecture/engineering-guidelines.md) · [Decision 0004](../../docs/decisions/0004-shared-institution-database-and-admin-portal.md)

## Prerequisites

- Node.js `>= 24` and `pnpm`
- Local PostgreSQL `18` (separate databases for local dev and integration tests)

## Configuration

Copy `.env.example` to `.env` inside `services/identity/` and set `DATABASE_URL` (and optionally `TEST_DATABASE_URL` for integration tests).

Key variables:
- `APP_ENV`: `development | test | staging | production` (required; invalid or missing values abort startup)
- `ENABLE_DEV_FIXTURES`: `true | false` (only permitted in `development` or `test`)
- `DEV_FIXTURE_PASSWORD`: standardized password for fictional development accounts (default `school-dev-2026!`)
- `DATABASE_URL`: PostgreSQL connection string

## Commands

Run from the repository root:

```powershell
pnpm install
pnpm db:migrate:identity
pnpm dev:identity
```

Build and tests:

```powershell
pnpm typecheck
pnpm build
pnpm test:identity
pnpm test:identity:integration
```

## Development fixture accounts

When launched with `pnpm dev:identity` (`APP_ENV=development`, `ENABLE_DEV_FIXTURES=true`), the service idempotently seeds **ITS Smart Academy**, **ITS Turismo Marche**, and six fictional accounts (default password `school-dev-2026!`):

| Email | ITS Smart Academy | ITS Turismo Marche | Platform |
| --- | --- | --- | --- |
| `sysadmin@dev.schoolmanager.local` | — | — | `system_admin` |
| `admin.smart@dev.schoolmanager.local` | `institution_admin` | — | — |
| `admin.turismo@dev.schoolmanager.local` | — | `institution_admin` | — |
| `multi.member@dev.schoolmanager.local` | `teacher` | `student` | — |
| `student.smart@dev.schoolmanager.local` | `student` | — | — |
| `student.turismo@dev.schoolmanager.local` | — | `student` | — |

Outside `development` and `test`, startup aborts before listening if `ENABLE_DEV_FIXTURES=true`, if any fixture evidence is detected in the database (batch record, `is_dev_fixture`/`fixture_batch_id`, or reserved fixture UUID prefix `00000000-0000-4000-8f00-...`), or if database verification fails.
