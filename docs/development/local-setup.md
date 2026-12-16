# Local development setup

**Scope** · Single operational reference for running, migrating, and testing the local School Manager stack.
**Last aligned** · 16 December 2026.

## Prerequisites

- **Node.js `>= 24`** with **pnpm** (pinned via `packageManager` in root [package.json](../../package.json))
- **PostgreSQL 18** running locally on `localhost:5432`
- **JDK 17 + Android SDK 35** (required for `apps/mobile`, e.g. Temurin JDK 17 + `apps/mobile/local.properties`)

## Planned local ports

| Component | Default URL | Status |
| --- | --- | --- |
| `services/identity` | `http://localhost:3000/api/v1` | Implemented |
| `apps/web` (User & Institution Admin portal) | `http://localhost:5173` | Implemented |
| `apps/admin` (Platform Admin portal) | `http://localhost:5174` | Implemented |
| `apps/mobile` (Android KMP app) | Emulator → `http://10.0.2.2:3000/api/v1` | Implemented |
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
pnpm dev:web
pnpm dev:admin
```

Verification suite:

```powershell
pnpm typecheck
pnpm build
pnpm test
pnpm test:identity:integration
```

For fixture account credentials and service-specific details, see [services/identity/README.md](../../services/identity/README.md). For Android KMP build and test commands (`.\gradlew.bat :shared:jvmTest` and `.\gradlew.bat :androidApp:assembleDebug`), see [apps/mobile/README.md](../../apps/mobile/README.md).
