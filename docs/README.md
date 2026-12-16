# School Manager documentation

**Scope** · Central registry for developers and AI agents covering product specifications, architecture, engineering standards, decisions, and active delivery tracking.
**Last aligned** · 16 December 2026.

School Manager is a monorepo for a user/institution web client (`apps/web/`), a platform admin web portal (`apps/admin/`), an Android/KMP client (`apps/mobile/`), and independent backend services.

## Documentation registry

| Document | Owns | Read when | Update when |
| --- | --- | --- | --- |
| [Product requirements](product/requirements.md) | Expected product behavior, roles, and functional scope | Planning or verifying user-facing behavior | Product behavior or scope changes |
| [Architecture and monorepo layout](architecture/overview.md) | Component ownership, repository layout, and service boundaries | Adding modules, services, or cross-component flows | Components or service boundaries change |
| [Identity and security](architecture/identity-and-security.md) | Accounts, memberships, RBAC catalog, session audiences, auth, cryptography | Changing authentication, authorization, or security policy | Identity or security rules change |
| [Data and reliability](architecture/data-and-reliability.md) | Database ownership, multi-tenancy, development fixtures, failover, deployment | Changing schemas, seeding, guards, or deployment | Persistence, fixture, or reliability rules change |
| [Engineering guidelines](architecture/engineering-guidelines.md) | Cross-cutting API error envelope, SQL migrations, localization, testing, licensing | Implementing any service, app, or test | Shared technical conventions change |
| [Decision log](decisions/README.md) | Index of durable approved Architectural Decision Records (ADRs) | Before changing architecture or questioning a past choice | A major architectural decision is approved or superseded |
| [Delivery roadmap](development/roadmap.md) | Future phases and planned releases | Checking what comes next | Future delivery sequence changes |
| [Implementation history](development/implementation-history.md) | Chronological quick reference of completed milestones and landed capabilities | Catching up on what already exists and when it landed | A milestone or major feature completes |
| [Known structural limitations](development/known-limitations.md) | Intentionally accepted compromises, safeguards, and revisit triggers | Evaluating trade-offs or deciding when to revisit debt | The user accepts or resolves a structural compromise |
| [Open decisions and risks](development/open-decisions.md) | Pending architectural/product decisions and potential risks with decision triggers | Starting a new milestone or resolving open questions | New open questions arise or are promoted into an ADR |
| [Local development setup](development/local-setup.md) | Local prerequisites, ports, PostgreSQL setup, and workspace commands | Setting up or running the local stack | Local ports, runtimes, or setup commands change |
| [Active identity pilot plan](development/plans/identity-pilot.md) | Active implementation plan for the Identity Pilot (Milestones 1–4) | Implementing or reviewing active pilot milestones | Milestone progress changes; remove after promotion to permanent docs + history |
| [Open Artifact archive](archive/README.md) | Historical context from the early prototype (non-normative) | Looking up early exploration ideas only | Read-only historical archive |

## Component and contract entry points

| Path | Responsibility |
| --- | --- |
| [AGENTS.md](../AGENTS.md) | Shared collaboration, planning, alignment, and commit rules for AI agents (`CLAUDE.md` and `GEMINI.md` import it) |
| [contracts/README.md](../contracts/README.md) | Registry of shared HTTP and async contracts (including [OpenAPI](../contracts/identity/openapi.yaml)) |
| [services/identity/README.md](../services/identity/README.md) | Identity service setup, environment variables, commands, and development fixture catalog |
| [apps/web/README.md](../apps/web/README.md) | User & Institution Admin React web portal (`:5173`, `user_portal` audience, IT/EN) |
| [apps/admin/README.md](../apps/admin/README.md) | Dedicated Platform Administration React web portal (`:5174`, `platform_admin` audience, IT/EN) |
| [apps/mobile/README.md](../apps/mobile/README.md) | Kotlin Multiplatform Android app (`shared` + `androidApp`, Ktor + Compose Material 3 + Keystore, IT/EN) |

## Documentation lifecycle and issue tracking

- **Single owning document:** Product requirements define behavior. Architecture defines ownership, security, data, and engineering standards. ADRs explain durable choices. Link to the owning document instead of duplicating rules.
- **Active plans vs. history (Promote-then-Delete):** `docs/development/plans/` holds **only active plans**. Permanent docs must not rely on an active plan as a long-term source of truth. When a plan finishes completely, promote any durable rules into permanent docs, add a concise summary to [implementation history](development/implementation-history.md), delete the completed plan file, and run `pnpm docs:check`.
- **GitHub Issues vs. `docs/development/`:** Track operational bugs, regressions, and contributor tasks in **GitHub Issues** (no duplicate bug file in Git). Keep [known structural limitations](development/known-limitations.md) and [open decisions](development/open-decisions.md) versioned in `docs/development/` so developers and offline AI agents always see accepted trade-offs and pending architectural decisions alongside the code.
- **Automated check:** Run `pnpm docs:check` to verify that all relative documentation links resolve and every active Markdown file under `docs/` is registered here or in `docs/decisions/README.md`.
