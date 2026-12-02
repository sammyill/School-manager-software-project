# 0003 · Identity ownership and pilot scope

**Status** · Accepted, 2 December 2026. The implementation plan is awaiting review.

## Context

A person may belong to more than one ITS and have a different role and local identity in each. The platform also needs a system administrator whose scope differs from an institution administrator's scope.

## Decision

Use a platform account for sign-in and institution-scoped memberships for local identities and role assignments. The identity service owns account and membership state. Each institution manages its own role assignments. Platform administrators have separate authorization. RBAC grants permissions through roles.

The pilot covers sign-in and viewing the authenticated user's institution roles. Develop it against synthetic accounts in two local test institutions, with a default development system administrator. The local development launcher enables fixtures explicitly. Production startup rejects fixture mode and any detected development fixture data.

## Consequences

- The identity pilot precedes event management. The [backend boundary decision](0001-service-boundaries.md) still governs the later .NET service.
- Authorization must distinguish the platform scope, the active institution, and the account's membership in that institution.
- The [pilot plan](../development/plans/identity-pilot.md) proposes the exact roles, fixture set, and startup checks for review.
