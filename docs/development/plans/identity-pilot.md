# Identity pilot implementation plan

**Status** · Proposed for review, 2 December 2026.

## Outcome and scope

A person signs in from the React web app or the Android app built with Kotlin Multiplatform, selects an institution they belong to, and sees their role there. A system administrator can see their platform role. The pilot covers identity and role visibility. Event management starts in the following release. [Product requirements](../../product/requirements.md) · [Decision 0003](../../decisions/0003-identity-ownership-and-pilot.md)

The pilot supports Italian and English for sign-in, role labels, institution selection, and error messages. Code, comments, and API error codes use English.

## Proposed account and membership model

| Entity | Purpose |
| --- | --- |
| Account | Stable global identity for sign-in and session ownership. |
| Institution | Organization that controls its memberships and role assignments. |
| Membership | A relationship between one account and one institution, with an optional local display alias. |
| Role | Named set of permissions with a platform or institution scope. |
| Role assignment | A platform role assigned to an account, or an institution role assigned to a membership. |

Use one membership per account and institution. The same account can have different aliases or roles across institutions. Keep aliases as display values in the pilot. Stable IDs identify accounts and memberships, and display aliases cannot grant access. If imports later need an institution-issued identifier, model it separately after confirming uniqueness and lifecycle requirements.

Use one local PostgreSQL identity database with institution-scoped relations. It supports the cross-institution account scenario with simple queries and migrations. An eventual requirement to restore or host each institution independently may require a different storage design. [Data and reliability](../../architecture/data-and-reliability.md)

## Proposed RBAC

Role definitions and permission keys start as a versioned catalog. An institution controls assignments within its own scope. The role editor and assignment UI belong to later work. Pilot assignments come from the local fixture set.

| Role | Scope | Proposed permissions and behavior |
| --- | --- | --- |
| System administrator | Platform | View the role in the pilot. Reserve platform institution administration for later. Institution access requires a separate membership and grant. |
| Institution administrator | One institution | View their own membership in the pilot. Reserve listing members and assigning institution roles for a later workflow. |
| Teacher | One institution | View their own membership and its roles. Lesson permissions enter with the didactics service. |
| Student | One institution | View their own membership and its roles. Course participation enters in a later release. |

Use an initial permission such as `organization.membership.read_self` for the three institution roles. The authenticated account identifier comes from the session. Scope lookups to that account and the selected institution on the server. Keep platform roles separate in the response and user interface. An institution administrator receives no platform role grants.

A fixed starting catalog keeps the pilot understandable and testable. Configurable roles offer more institutional autonomy and add policy and administration work. Review who can appoint or remove an institution administrator before exposing role assignment to real users.

## Development fixture design

Use **ITS Smart Academy** and **ITS Turismo Marche** as local fixture institution labels. Use fictional accounts and synthetic relationships. Provide a memorable, standardized password for these accounts through the local developer setup, including the default fixture administrator.

The proposed set has six accounts:

| Fixture | ITS Smart Academy | ITS Turismo Marche | Platform |
| --- | --- | --- | --- |
| System administrator | — | — | System administrator |
| Smart administrator | Institution administrator | — | — |
| Tourism administrator | — | Institution administrator | — |
| Cross-institution member | Teacher | Student | — |
| Smart student | Student | — | — |
| Tourism student | — | Student | — |

The local development launcher sets `APP_ENV=development` and `ENABLE_DEV_FIXTURES=true` by default. These are proposed variable names. Startup treats missing or invalid runtime configuration as an error. Credential verification for fixture accounts requires both conditions. Use a separate local database and idempotent seeding. A repeated local start should preserve data entered during development.

Tag fixture records with durable evidence of their origin and use reserved fixture identifiers. Check the batch marker and record-level evidence so that a partial database copy is still detectable. The institution display names may match live institutions and therefore serve as labels only.

Before the service accepts requests, validate the runtime environment and check the database for fixtures. Outside development, an enabled fixture flag or detected fixture data causes a startup failure, even if seeding is disabled. A database that cannot be checked also fails startup. Disabling fixture mode disables fixture authentication. Production provisioning uses its own reviewed process for administrators. [Development fixture policy](../../architecture/data-and-reliability.md#development-fixtures)

## Implementation sequence

1. **Foundation.** Add the NestJS identity project, PostgreSQL migrations, and the React and Kotlin Multiplatform shells in their planned locations. Establish the initial authenticated account and membership read contract. Document actual startup and test commands.
2. **Identity and fixtures.** Implement accounts, memberships, role assignments, development seeding, and startup guards. Use the real session and permission checks when signing in with fixture credentials. Test account scoping and startup failures at the service boundary.
3. **Pilot interface.** Add sign-in, institution selection, and role display to web and Android. Keep the screen focused on the user's own memberships. Add and verify Italian and English for every visible state.
4. **Readiness for real users.** Review invitations, school code, recovery, administrator provisioning, and WebAuthn with opaque DPoP-bound tokens before enabling a live pilot. Confirm the standard flow on web and Android with the chosen libraries. [Identity and security](../../architecture/identity-and-security.md)

## Acceptance checks

- The cross-institution member signs in once and sees Teacher in ITS Smart Academy and Student in ITS Turismo Marche. Each institution gets its own alias if configured.
- The Smart student sees only their own eligible institution. A direct request for details or roles in the other institution is rejected on the server.
- The system administrator sees a platform role without receiving an institution membership or role automatically.
- The default development launch seeds two institutions and six fictional accounts. Subsequent launches do not duplicate them. Turning fixture mode off disables fixture sign-in.
- Production refuses to start with fixture mode enabled, with fixtures in the database even when fixture mode is disabled, or when it cannot verify the database. Test a partial fixture copy as well as a clean production-configured database without fixtures.
- Web and Android show role labels, empty states, and login errors in both supported languages.

## Review decisions

- Approve one account with one membership and optional display alias per institution for the pilot.
- Approve the four starting roles and the six-account fixture set, or specify the roles or scenarios to add.
- Confirm that fixture passwords are for the local pilot and that the live onboarding and WebAuthn/DPoP flow receive their own review before a pilot with real users.
