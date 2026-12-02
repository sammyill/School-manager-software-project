# Delivery roadmap

The repository contains documentation and the [historical prototype](../archive/README.md). Add startup commands and tests when the corresponding components are implemented.

## Identity-only pilot

Review the [identity pilot plan](plans/identity-pilot.md) before implementation. The plan covers the minimum NestJS, React, Android, and PostgreSQL foundations, fictional users, institution-specific RBAC, and production startup guards.

The first user flow is sign-in followed by a view of the account's role within its selected institution. It validates account separation, membership scope, and localization on web and Android. Event management starts in the following release.

## Event management release

Introduce the .NET didactics service and connect it to the identity contract. Implement authorized reading and editing of branches and events on web and Android. Verify ancestor visibility rules, cross-institution access denial, and the relevant online verification rules for critical actions.

## Later phases

Extend the didactics service with enrollments and attendance, then assignments, submissions, and reviews. Add the Python worker when an AI use case is approved. The [deployment path](../architecture/data-and-reliability.md#deployment-path) starts without containers and later adds Compose and Kubernetes.
