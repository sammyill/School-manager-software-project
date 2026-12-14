# Shared contracts (`contracts/`)

Versioned interface contracts shared across backend services, web portals (`apps/web/`, `apps/admin/`), and mobile clients (`apps/mobile/`).

| Path | Format | Owner | Status |
| --- | --- | --- | --- |
| [identity/openapi.yaml](identity/openapi.yaml) | OpenAPI 3.1 | `services/identity` | Active (Milestone 1+) |

Update the relevant contract whenever a public route, request/response payload, security scheme, or error code changes, and keep client implementations aligned.
