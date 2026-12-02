# 0001 · Backend service boundaries

**Status** · Accepted, 1 December 2026.

## Context

The platform serves autonomous ITS institutions. Identity has its own operational lifecycle. The educational core must eventually handle peak check-in and check-out traffic. AI workloads have separate performance and dependency needs.

## Decision

Use **NestJS for identity** and **.NET for the modular didactics monolith**, in the same repository with independent deploys. Add a **Python worker for AI** with the first approved use case. One framework for both services would reduce the number of build chains. The accepted split preserves C# for the educational core and draws on the Node OAuth/OIDC ecosystem for identity. [Architecture and layout](../architecture/overview.md)

## Consequences

- The full product maintains two backend ecosystems and adds Python when AI is introduced.
- Integration requires explicit contracts, end-to-end verification, and clear data ownership.
- Additional replicas or background processes can handle distinct loads before the team introduces more service boundaries.
- The [identity-only pilot decision](0003-identity-ownership-and-pilot.md) stages the introduction of the .NET service after the pilot.
