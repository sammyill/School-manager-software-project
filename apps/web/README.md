# User & Institution Web Portal (`apps/web`)

React + Vite web client for regular users (students, teachers, self-registered accounts) and **Institution Administrators**, authenticating via the `user_portal` session audience (`sm_session` cookie).

- **Contract:** [contracts/identity/openapi.yaml](../../contracts/identity/openapi.yaml)
- **Architecture:** [Decision 0004](../../docs/decisions/0004-shared-institution-database-and-admin-portal.md) · [Product requirements](../../docs/product/requirements.md)

## Capabilities

- Sign in and open self-registration (`/api/v1/auth/register`) with zero initial institution permissions.
- Institution switcher displaying proper institution names, local display aliases, assigned roles, and effective permissions.
- Public active ITS directory and user membership request workflow (`student`, `teacher`, `institution_admin`) with status tracking and cancellation of pending requests.
- **Institution Administration** panel (shown only when the selected institution grants `institution_admin`): member listing, exact-email member association/provisioning, role/alias/status editing, and approval/rejection of pending requests.
- Full Italian (`it`) and English (`en`) localization via `@school-manager/i18n`.

## Configuration & Commands

Optional environment variable:
- `VITE_API_BASE_URL` (default: `http://localhost:4300/api/v1`)

Run from the repository root:

```powershell
pnpm dev:web
pnpm --filter @school-manager/web build
pnpm --filter @school-manager/web test
```

Default development URL: `http://localhost:4301` (can be used simultaneously alongside `apps/admin` on `http://localhost:4302` in the same browser).
