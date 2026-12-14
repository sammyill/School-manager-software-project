# Architecture and monorepo layout

**Scope** · Monorepo layout, component ownership, and cross-service boundaries.
**Last aligned** · 14 December 2026.

The applications live in one repository. Backend services are independently deployable. See the [service boundary decision](../decisions/0001-service-boundaries.md) for the choice of NestJS, .NET, and Python.

## Planned layout

| Path | Responsibility |
| --- | --- |
| `apps/web/` | React web client for regular users and institution administrators. |
| `apps/admin/` | Dedicated React web portal for platform system administrators. |
| `apps/mobile/` | Kotlin Multiplatform project, starting with Android. |
| `packages/` | Shared internal frontend packages (UI primitives, i18n IT/EN resources, typed API client). |
| `services/identity/` | NestJS for accounts, sign-in, sessions, institution memberships, roles, and revocations. |
| `services/school-core/` | Modular .NET monolith for events and lessons, including authorization against the specific educational resource. Enrollments, attendance, and assignments follow as modules. |
| `services/ai/` | Python worker for asynchronous AI jobs after the first use case is approved. |
| `contracts/` | Shared contracts. The initial proposal is OpenAPI for HTTP and versioned schemas for asynchronous messages. |
| `infra/compose/` | Docker Compose configuration after the first deployment without containers. |
| `infra/kubernetes/` | Configuration for a later multi-node Kubernetes deployment. |

Create each directory with the corresponding code and configuration. Document actual prerequisites, configuration, commands, and tests alongside the component. The [roadmap](../development/roadmap.md) defines when components enter the build.

## Service boundaries

- **Identity owns account and organization membership state.** An institution is responsible for role assignments in its scope. Identity stores assignments, enforces who can change them, and publishes session and authorization contracts. [Identity and security](identity-and-security.md)
- **The .NET core owns educational resources.** It checks the permission on the specific resource and its institution after identity verification. Each service writes its own tables. [Data and reliability](data-and-reliability.md)
- **The AI worker handles explicit jobs.** The core will send the minimum information required and retain the output and human review. Job processing has its own lifecycle.
- **Web, admin portal, and Android use the same public contract.** Plan compatibility for released clients when changing it. The API uses stable error codes and the clients render localized messages. See [Decision 0004](../decisions/0004-shared-institution-database-and-admin-portal.md) for the separation between `apps/web/` and `apps/admin/`.

## Implementation conventions

- Keep product rules in the service that owns the resource. Share versioned contracts across languages.
- Update the contract and check affected clients when changing an API response.
- Measure interactive path contention before extracting an additional service. A background process can use the existing service and data boundaries.
- Review [identity and security](identity-and-security.md), [data and reliability](data-and-reliability.md), and [engineering guidelines](engineering-guidelines.md) when changing authentication, storage, API contracts, or deployment.
