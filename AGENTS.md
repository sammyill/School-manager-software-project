# School Manager agent instructions

## Start here

- Read [docs/README.md](docs/README.md) first (the central documentation registry), then the relevant requirements, architecture, engineering guidelines, open decisions, and ADRs before changing the project. Use [implementation history](docs/development/implementation-history.md) to see what is already built and [delivery roadmap](docs/development/roadmap.md) for upcoming releases.
- Read [identity and security](docs/architecture/identity-and-security.md) for accounts, roles, tokens, devices, and cryptography. Read [data and reliability](docs/architecture/data-and-reliability.md) for persistence, cache, failover, and deployment. Treat the Open Artifact archive as historical context.
- Inspect the component's actual manifests and scripts for build and test commands. Paths shown as planned in the documentation become real as the implementation lands.

## Plan, review, and challenge proposals

- For every new feature, restructuring, or refactor, prepare a plan and obtain the user's review and approval before implementation. Cover scope, trade-offs, alternatives, tests, and decisions that affect behavior. Save active plans under `docs/development/plans/` and keep their review status current.
- A small hotfix that narrowly restores documented behavior may proceed directly. Treat a change to architecture, security policy, or product behavior as planned work.
- Evaluate the user's feature proposals on their merits. Raise concrete problems and trade-offs, propose better options, and discuss material compromises before implementation.
- When the user accepts a structural compromise, record the expected behavior and its trade-off in [known structural limitations](docs/development/known-limitations.md). Track pending architectural/product choices in [open decisions](docs/development/open-decisions.md) until promoted into an ADR. Track operational bugs in GitHub Issues rather than duplicating a bug log in `docs/`.

## Keep the repository aligned

- Write documentation, code, identifiers, and code comments in English. Provide all user-facing labels, messages, and errors in Italian and English through localization resources.
- Update the owning source document, code, API contract, tests, and translations together when their content changes. Link to the owning document from other pages. Record durable architectural changes in the [decision log](docs/decisions/README.md).
- Follow the **Promote-then-Delete** lifecycle for plans: keep `docs/development/plans/` strictly for active work. When a milestone lands, add a concise entry to [implementation history](docs/development/implementation-history.md). When a plan is fully implemented, promote any remaining durable rules into permanent docs, remove the completed plan file, and update [docs/README.md](docs/README.md).
- Preserve institution and service boundaries. Enforce authorization and data invariants on the server. Keep development fixtures behind their explicit guards.
- Run the relevant checks (including `pnpm docs:check` when touching documentation) and report what ran. After verification, automatically create a local commit for the completed work. Stage only the task's files and preserve unrelated staged work. Report the commit hash or the concrete failure.
- Add a `Co-authored-by: Name <email>` trailer for each agent that actually contributed. Use the agent's official attribution when available. For Codex use `Co-authored-by: Codex <noreply@openai.com>`. If a tool provides no attribution address, use the agent name with a repository-local `@school-manager.invalid` address. Use real contributors and avoid duplicate trailers.
