# Delivery roadmap

**Scope** · Forward-looking sequence of planned releases and upcoming milestones. For already completed work, see [implementation history](implementation-history.md).
**Last aligned** · 14 December 2026.

## Identity-only pilot (active)

Tracked in the active [identity pilot plan](plans/identity-pilot.md).

- **Next — Milestone 2:** Platform Admin APIs (`/api/v1/platform/*`), Institution Admin APIs (`/api/v1/institutions/:institutionId/*`), self-registration with zero permissions, public active institution directory, membership request/approval workflows, and audit logging.
- **Milestone 3:** Shared internal packages (`packages/api-client`, `packages/i18n`, `packages/ui`), dedicated Superadmin portal (`apps/admin/`), and User/Institution portal (`apps/web/`) in Italian and English.
- **Milestone 4:** Android Kotlin Multiplatform client (`apps/mobile/`) consuming the shared OpenAPI contract in Italian and English.
- **Milestone 5 (Live readiness gate):** Dedicated security review covering WebAuthn/Passkeys, opaque tokens bound with DPoP, Android Keystore + OAuth PKCE, email verification, user-consent invitations, account recovery, and live administrator provisioning ([open decisions](open-decisions.md)).

## Event management release

Introduce the .NET didactics service (`services/school-core/`) on its own shared multi-institution PostgreSQL database and connect it to the identity contract. Implement authorized reading and editing of branches and events on web and Android. Verify ancestor visibility rules, cross-institution access denial, and the relevant online verification rules for critical actions.

## Later phases

Extend the didactics service with enrollments and attendance, then assignments, submissions, and reviews. Add the Python worker (`services/ai/`) when an AI use case is approved. The [deployment path](../architecture/data-and-reliability.md#deployment-path) starts without containers and later adds Compose and Kubernetes.
