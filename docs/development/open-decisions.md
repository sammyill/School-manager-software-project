# Open decisions and architectural risks

**Scope** · Centralized registry of pending product, security, and architectural decisions that could affect future milestones. When a decision is finalized, record it in the [decision log](../decisions/README.md), update the owning specification, and remove the entry here.
**Last aligned** · 14 December 2026.

Operational bugs and contributor tasks are tracked in **GitHub Issues**, not in this file. Intentionally accepted compromises belong in [known structural limitations](known-limitations.md).

## Pending decisions

| ID | Area | Question / Risk | Decide before |
| --- | --- | --- | --- |
| OD-01 | Licensing | Choose the repository's open-source license (compatible with [Decision 0002](../decisions/0002-open-source-distribution.md)). | First public release |
| OD-02 | Identity & Security | Select WebAuthn + OAuth/DPoP libraries, access/refresh token lifetimes, introspection cache window, critical-action classification, and outage freshness rules ([Identity and security](../architecture/identity-and-security.md)). | Milestone 5 (live users) |
| OD-03 | Identity & Onboarding | Define email verification, user-consent invitation acceptance flow (replacing pilot direct association), account recovery, live administrator CLI provisioning, and optional `school_code` semantics. | Milestone 5 (live users) |
| OD-04 | Identity & Transport | Define hybrid post-quantum TLS fallback policy, mTLS enrollment/rotation/revocation for services or managed terminals, and Android OAuth PKCE + Keystore key binding. | Milestone 5 (live users) |
| OD-05 | Data & Reliability | Decide whether to evaluate/enforce PostgreSQL Row-Level Security (RLS) inside `services/school-core` alongside application-level `institution_id` scoping. | `services/school-core` kickoff |
| OD-06 | Data & Reliability | Choose open-source engines for caching (e.g. Valkey vs Redis AGPLv3) and document storage (e.g. CouchDB vs FerretDB), and define availability / RPO targets for multi-node failover ([Data and reliability](../architecture/data-and-reliability.md)). | Event management / Compose & Kubernetes phases |
| OD-07 | Product (Didactics) | Define effective visibility for a root event branch left on `INHERIT`, anonymous access rules for `OPEN` events, and rules for moving, canceling, or archiving event branches ([Product requirements](../product/requirements.md)). | Event management release |
| OD-08 | Product (Identity) | Decide whether future institutional imports need a dedicated unique institutional identifier separate from display-only `local_alias`. | Bulk import / institution onboarding |
