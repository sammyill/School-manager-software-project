# Platform Administration Portal (`apps/admin`)

Dedicated React + Vite web portal for **System Administrators** (`system_admin`), authenticating via the isolated `platform_admin` session audience (`sm_admin_session` cookie).

- **Contract:** [contracts/identity/openapi.yaml](../../contracts/identity/openapi.yaml)
- **Architecture:** [Decision 0004](../../docs/decisions/0004-shared-institution-database-and-admin-portal.md) · [Identity and security](../../docs/architecture/identity-and-security.md)

## Capabilities

- Dedicated System Administrator sign-in (`/api/v1/auth/admin/login`) rejecting non-platform accounts.
- Create, edit, suspend, and reactivate ITS institutions, and appoint or revoke Institution Administrators.
- Create, edit, suspend, and reactivate platform accounts, and grant or revoke `system_admin` (enforcing server-side `LAST_SYSTEM_ADMIN_GUARD`).
- Review (`approve` / `reject`) pending `institution_admin` membership requests.
- Inspect immutable platform and institution audit logs.
- Full Italian (`it`) and English (`en`) localization via `@school-manager/i18n`.

## Configuration & Commands

Optional environment variable:
- `VITE_API_BASE_URL` (default: `http://localhost:4300/api/v1`)

Run from the repository root:

```powershell
pnpm dev:admin
pnpm --filter @school-manager/admin build
pnpm --filter @school-manager/admin test
```

Default development URL: `http://localhost:4302` (can be used simultaneously alongside `apps/web` on `http://localhost:4301` in the same browser).
