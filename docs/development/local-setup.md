# Local development setup

**Scope** · Single operational reference for running, migrating, and testing the local School Manager stack.
**Last aligned** · 14 December 2026.

## Prerequisites

- **Node.js `>= 24`** with **pnpm** (pinned via `packageManager` in root [package.json](../../package.json))
- **PostgreSQL 18** running locally on `localhost:5432`
- **JDK 17/21 + Android SDK** (required starting from Milestone 4 for `apps/mobile`)

## Planned local ports

| Component | Default URL | Status |
| --- | --- | --- |
| `services/identity` | `http://localhost:3000/api/v1` | Implemented |
| `apps/web` (User & Institution Admin portal) | `http://localhost:5173` | Planned (Milestone 3) |
| `apps/admin` (Platform Admin portal) | `http://localhost:5174` | Planned (Milestone 3) |
| PostgreSQL 18 | `localhost:5432` | Required locally |

## Local PostgreSQL setup

Create a dedicated local development role and two empty databases (`school_manager_identity_dev` and `school_manager_identity_test`):

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -p 5432 -U postgres -d postgres `
  -c "CREATE ROLE school_manager_dev WITH LOGIN PASSWORD 'school_manager_dev';" `
  -c "CREATE DATABASE school_manager_identity_dev OWNER school_manager_dev;" `
  -c "CREATE DATABASE school_manager_identity_test OWNER school_manager_dev;"
```

Copy [services/identity/.env.example](../../services/identity/.env.example) to `services/identity/.env` (untracked by Git) and point `DATABASE_URL` and `TEST_DATABASE_URL` to those databases.

## Common workspace commands

Run from the repository root:

```powershell
pnpm install
pnpm docs:check
pnpm db:migrate:identity
pnpm dev:identity
```

Verification suite:

```powershell
pnpm typecheck
pnpm build
pnpm test:identity
pnpm test:identity:integration
```

For fixture account credentials and service-specific details, see [services/identity/README.md](../../services/identity/README.md).
