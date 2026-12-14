# Known structural limitations

**Scope** · Intentionally accepted implementation compromises, their safeguards, and criteria for revisiting them. Operational bugs belong in GitHub Issues; pending choices belong in [open decisions](open-decisions.md).
**Last aligned** · 14 December 2026.

Record implementation compromises here after user review and acceptance. The expected behavior belongs in the relevant requirements or architecture document. Link that document and the plan or decision that explains the compromise.

Each entry should explain the accepted behavior, its impact, options considered, safeguards, and what would justify revisiting it.

## Accepted limitations

### Shared PostgreSQL database across institutions (per service boundary)

- **Owning docs:** [Data and reliability](../architecture/data-and-reliability.md#storage-ownership) · [Decision 0004](../decisions/0004-shared-institution-database-and-admin-portal.md)
- **Accepted behavior:** Within each backend service (`services/identity`, and later `services/school-core`), all institutions share one PostgreSQL database with `institution_id`-scoped tables instead of dedicated per-institution databases.
- **Impact:** Point-in-time restore, physical export, or isolated offboarding of a single institution is more complex than restoring a dedicated database, and a single institution's traffic spike shares database resources with other institutions.
- **Options considered:** One database per institution; one PostgreSQL schema per institution.
- **Safeguards:** Strict server-side authorization scoped by `institution_id`, composite/unique relational constraints, automated cross-institution denial tests, and evaluation of PostgreSQL Row-Level Security (RLS) when `services/school-core` is added.
- **Revisit triggers:** Regulatory or contractual requirements for physical per-institution storage isolation, or sustained noisy-neighbor contention that indexing and partitioning cannot mitigate.

### Direct membership association by Institution Administrators during the pilot

- **Owning docs:** [Product requirements](../product/requirements.md#identity-pilot) · [Decision 0004](../decisions/0004-shared-institution-database-and-admin-portal.md)
- **Accepted behavior:** When an Institution Administrator adds an already-registered account to their institution by exact email, the membership and assigned role become active immediately without waiting for explicit user acceptance of an invitation.
- **Impact:** An existing user can be associated with an additional institution without first confirming consent.
- **Options considered:** Email/in-app invitation flow requiring explicit user acceptance before activating the membership.
- **Safeguards:** Institution Administrators must provide the exact email address and cannot browse or enumerate global platform accounts or discover other institutions the user belongs to. The new membership is immediately visible to the user, and every administrative assignment is recorded in the audit log.
- **Revisit triggers:** Readiness for live multi-institution onboarding with real users, where explicit invitation acceptance and email verification are planned.

### Password authentication during the local pilot before WebAuthn and DPoP

- **Owning docs:** [Identity and security](../architecture/identity-and-security.md#authentication) · [Open decisions](open-decisions.md)
- **Accepted behavior:** Local development and pilot workflows authenticate via password hashes (`scrypt`/`argon2id`) and opaque database-backed session tokens rather than WebAuthn passkeys and DPoP-bound tokens.
- **Impact:** Pilot authentication does not yet provide phishing-resistant credentials, sender-constrained tokens, or email verification.
- **Options considered:** Implementing WebAuthn, DPoP, and email invitations before any pilot UI or administration workflows.
- **Safeguards:** Sessions are stored server-side as hashed opaque tokens with strict audience separation (`platform_admin`, `user_portal`, `mobile`), fixture accounts are strictly blocked outside explicit local development mode, and production startup fails closed if fixture mode is enabled or fixture data is detected.
- **Revisit triggers:** Any deployment intended for real users (Milestone 5 readiness review).

The [Open Artifact archive](../archive/README.md) describes the earlier prototype.
