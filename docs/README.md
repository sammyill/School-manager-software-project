# School Manager documentation

School Manager is a monorepo for a web client, an Android client, and independent backend services. The pilot focuses on identity and institution roles.

| Question | Source |
| --- | --- |
| What does the pilot deliver and what comes later? | [Product requirements](product/requirements.md) |
| Which component owns a rule, data store, or contract? | [Architecture and monorepo layout](architecture/overview.md) |
| How do accounts, memberships, roles, and login work? | [Identity and security](architecture/identity-and-security.md) |
| How do persistence, development fixtures, and deployment work? | [Data and reliability](architecture/data-and-reliability.md) |
| What is the delivery sequence? | [Delivery roadmap](development/roadmap.md) |
| What will be implemented in the identity pilot? | [Identity pilot plan for review](development/plans/identity-pilot.md) |
| Which architectural choices have been approved? | [Decision log](decisions/README.md) |
| Which structural compromises have been accepted? | [Known structural limitations](development/known-limitations.md) |
| Where can I find the original prototype? | [Open Artifact archive](archive/README.md) |

## Keep documentation aligned

Product requirements define behavior. Architecture defines ownership and boundaries. Decision records explain durable choices. Implementation plans are proposals until approved. Update the owning document when implementation changes an approved rule or contract. Link to it from other pages.

[AGENTS.md](../AGENTS.md) is the common entry point for Codex, Claude Code, and Google Antigravity. [CLAUDE.md](../CLAUDE.md) and [GEMINI.md](../GEMINI.md) import it. [Codex](https://developers.openai.com/codex/guides/agents-md) · [Claude Code](https://code.claude.com/docs/en/memory) · [Antigravity](https://antigravity.google/docs/rules/) · [Gemini CLI](https://geminicli.com/docs/cli/gemini-md/)
