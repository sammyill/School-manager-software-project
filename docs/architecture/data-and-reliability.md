# Data and reliability

**Scope** · Storage ownership, multi-institution tenancy, development fixtures, reliability, and deployment stages.
**Last aligned** · 14 December 2026.

## Storage ownership

| Store | Responsibility |
| --- | --- |
| **PostgreSQL** | Source of truth for identity accounts, memberships, roles, sessions, and revocations. The didactics service owns its events and subsequent enrollments, attendance, assignments, and submissions. Each service owns its tables and migrations. |
| **Redis or a compatible engine** | Caching and real-time notifications. Its use for short-lived token state and replay tracking is open. If it becomes part of authorization, test eviction and failover for protected operations. |
| **Document database** | Planned foundation dependency. Institution display preferences are a candidate use case. Select an engine compatible with the [open-source distribution decision](../decisions/0002-open-source-distribution.md). |

Within each service boundary, institutions share a single PostgreSQL database with `institution_id`-scoped tables rather than using one database per institution. This choice is separate from service ownership (`services/identity` and `services/school-core` still own separate databases). Enforce cross-institution isolation through server-side authorization, composite/unique constraints, and automated cross-institution denial tests, and evaluate PostgreSQL Row-Level Security when `services/school-core` is introduced. See [Decision 0004](../decisions/0004-shared-institution-database-and-admin-portal.md) and [known structural limitations](../development/known-limitations.md).

## Development fixtures

- The standard local development command enables fixtures through an explicit environment variable in an explicitly development runtime. Credentials are fictional and intentionally easy to remember. Use a separate local database.
- Other environments refuse to start if fixture mode is requested. Production also refuses to start when it detects fixture data, including after a development database is copied into production with seeding disabled.
- Fixture records need reliable provenance and identifiers (batch table `fixture_batches`, record-level `is_dev_fixture` / `fixture_batch_id` markers, and reserved deterministic UUID prefix `00000000-0000-4000-8f00-...`). Run the fail-closed startup guard before serving requests so partial database copies and unverifiable databases abort startup outside `development`/`test`.
- Default administrator credentials belong to the development fixture set. A live administrator requires an explicit, secure provisioning flow.

## Load and failures

- Check-in is the expected peak workload once attendance exists. Confirm an entrance after the transaction commits. A retry of the same operation returns the same result. Preserve the difference between duplicate check-in and an actual exit and re-entry.
- Queue notifications or AI processing after the main write where practical. Consider a persistent queue or transactional outbox when delivery must survive an interruption between writing and publishing.
- Identity and the .NET core can run replicas on different nodes. Identity replicas share one logical issuer and consistent state. Database failover keeps one primary eligible for writes.
- Measure availability after losing nodes or a primary and record the confirmed writes preserved. Network, load balancing, databases, and spare capacity all affect the result. Availability and acceptable data-loss targets remain open. [PostgreSQL replication](https://www.postgresql.org/docs/current/warm-standby.html) · [Kubernetes replica placement](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/)

## Deployment path

1. **Initial deployment without Docker.** Version prerequisites, configuration, migrations, and health checks for the active services.
2. **Docker Compose.** Package repeatable test and coordinated deployment environments.
3. **Multi-node Kubernetes.** Spread replicas across failure domains and test rolling updates, failover, and recovery under load. Keep migrations compatible with overlapping application versions during releases. [Compose in production](https://docs.docker.com/compose/how-tos/production/) · [Kubernetes deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)
