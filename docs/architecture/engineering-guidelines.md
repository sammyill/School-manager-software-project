# Engineering guidelines

**Scope** · Cross-cutting implementation standards for backend services, frontend apps, contracts, and tests.
**Last aligned** · 14 December 2026.

## Language and localization

- Write documentation, source code, database identifiers, comments, commit messages, and API error codes in **English**.
- Provide all user-facing UI labels, validation messages, empty states, and localized API error messages in **Italian (`it`) and English (`en`)** through shared localization resources.
- Display institution names (for example, **ITS Smart Academy** and **ITS Turismo Marche**) as proper names without translation.

## HTTP API and error contract

- Version public HTTP routes under `/api/v1` and document every endpoint, request/response schema, and error code in `contracts/`.
- Return errors using the standard structured envelope:

```json
{
  "error": {
    "code": "STABLE_ENGLISH_CODE",
    "message": "English fallback description",
    "details": {}
  }
}
```

- Keep `error.code` stable once published so `apps/web`, `apps/admin`, and `apps/mobile` can map codes reliably to localized Italian/English messages.
- Validate all request payloads, path parameters, and query parameters at the API boundary before reaching domain logic.

## Persistence and migrations

- Each backend service owns its PostgreSQL database, schema, and migrations; services never read or write another service's tables directly.
- Use explicit, version-controlled SQL migrations (for `services/identity`, managed with Drizzle ORM + `pg` under `services/identity/drizzle/`).
- Enforce core relational invariants in PostgreSQL (unique indexes, partial unique indexes, foreign keys, `CHECK` constraints) in addition to application-level checks.
- Keep migrations backward-compatible with overlapping versions once multi-node deployment begins.

## Security and runtime configuration

- Validate runtime environment variables on startup (`APP_ENV`, `DATABASE_URL`, feature flags) and fail closed on missing, invalid, or unsafe configuration.
- Enforce authorization, institution scoping, audience isolation (`user_portal` vs `platform_admin` vs `mobile`), and anti-lockout invariants on the server.
- Never commit `.env` files, real credentials, or live tokens; provide sanitized `.env.example` templates instead.
- Verify that every new mandatory dependency complies with [Decision 0002](../decisions/0002-open-source-distribution.md).

## Testing and verification

- Pair fast unit tests (pure config, crypto, RBAC catalog, formatting) with real database integration tests for persistence, authorization boundaries, and startup guards.
- Run integration tests against a dedicated test database (`TEST_DATABASE_URL`) rather than the local development database.
- Before committing, run the relevant checks (`pnpm docs:check`, `pnpm typecheck`, `pnpm build`, unit tests, and integration tests) and report what ran.
