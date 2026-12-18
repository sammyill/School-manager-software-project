# Local development setup

**Scope** · Single operational reference for running, migrating, and testing the local School Manager stack.
**Last aligned** · 18 December 2026.

## Prerequisites

- **Node.js `>= 24`** with **pnpm** (pinned via `packageManager` in root [package.json](../../package.json))
- **PostgreSQL 18** running locally on `localhost:5432`
- **JDK 17 + Android SDK 35** (required for `apps/mobile`, e.g. Temurin JDK 17 + `apps/mobile/local.properties`)

## Local port allocation

School Manager reserves the **`4300–4329`** port block so it does not collide with standard ports (`3000`, `5173`, `5174`, `8080`) used by other projects or VMs. All ports can be overridden via environment variables (`IDENTITY_PORT`, `WEB_PORT`, `ADMIN_PORT`).

| Component | Default URL | Status |
| --- | --- | --- |
| `services/identity` | `http://localhost:4300/api/v1` | Implemented |
| `apps/web` (User & Institution Admin portal) | `http://localhost:4301` | Implemented |
| `apps/admin` (Platform Admin portal) | `http://localhost:4302` | Implemented |
| `apps/mobile` (Android KMP app) | Emulator → `http://10.0.2.2:4300/api/v1` | Implemented |
| `services/school-core` (.NET) | `http://localhost:4310` | Reserved (next release) |
| `services/ai` (Python) | `http://localhost:4320` | Reserved (later phase) |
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

Run the full local stack (Identity backend + User Web portal + Admin Web portal) in one terminal:

```powershell
pnpm dev
```

Override ports on the fly if needed:

```powershell
$env:IDENTITY_PORT="4400"; $env:WEB_PORT="4401"; $env:ADMIN_PORT="4402"; pnpm dev
```

Or run individual components:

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
