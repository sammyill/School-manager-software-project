# Product requirements

## Institutions and accounts

School Manager is a shared platform for autonomous ITS institutions. The initial audience is ITS institutions in the Marche region of Italy. The identity service manages the sign-in account. Each institution manages its own memberships and assigns roles to its members. An account can belong to several institutions with different roles and a local identity or alias in each. System administrators have a platform role separate from institution membership.

## Identity pilot

- **Clients.** A React user/institution web client (`apps/web/`), a dedicated React platform-admin web portal (`apps/admin/`), and an Android app built with Kotlin Multiplatform (`apps/mobile/`). iOS follows later.
- **User experience.** Sign in, self-register with zero initial permissions, browse active institutions and request membership with a target role (`student`, `teacher`, or `institution_admin`), view approved organizations and roles, and view pending requests. System administrators manage institutions, platform accounts, platform roles, and institution administrator appointments from `apps/admin/`. Institution administrators manage their institution's members, roles (up to `institution_admin`), and pending membership requests from `apps/web/`.
- **Role-based access.** Permissions are associated with roles. Institution permissions only apply in the institution that granted them. Authorization is enforced on the server.
- **Development fixtures.** The default local development launch uses fictional users and memorable passwords, with one system administrator. The two test institutions are **ITS Smart Academy** and **ITS Turismo Marche**. Their real names identify target institutions. The users and memberships are synthetic. [ITS Smart Academy](https://www.itssmart.it/faq/) · [ITS Turismo Marche](https://www.itsturismomarche.it/la-fondazione/)
- **Production startup.** The service rejects an attempt to enable fixtures outside development and refuses to start against a database containing development fixtures, even when seeding is disabled. See the [fixture policy](../architecture/data-and-reliability.md#development-fixtures).
- **Languages.** All user-facing content is available in Italian and English. Documentation, source code, and code comments use English. Institution names are displayed as proper names.

## Release after the identity pilot

Event and lesson management starts after the pilot. Authorized users can view, create, and modify branches and events. Branches form a tree with no fixed depth. A leaf represents a single event with its own date, time, and time zone.

Nodes can be public (`OPEN`), restricted (`CLOSED`), or inherited (`INHERIT`). An inherited node follows its nearest ancestor with an explicit rule. An explicit descendant rule replaces inheritance for that descendant. The effective rule for a root left on `INHERIT` remains undecided.

## Planned evolution

- **Enrollment and attendance.** Enrollment records expected participation. Check-in and check-out record actual attendance. When advance registration is required, only approved enrollments allow check-in. Support multiple attendance intervals and preserve an audit trail for corrections.
- **Calendars, notifications, and scheduling.** Personal and discovery calendars, recurring generation of individual lessons, and notifications. Review details in the [original specification](../archive/School_Manager_Starter_Spec_v1.0.md) against the multi-institution model before implementation.
- **Assignments and AI.** Keep original submissions, automated suggestions, and human decisions distinguishable when adding assignments, feedback, and review.
- **Later mobile features.** iOS and evaluation of suitable NFC interactions. A future chat would have a separate end-to-end encryption design.

## Open product choices

- Email verification, account recovery, user-consent invitation acceptance flow (replacing direct association in later releases), and the purpose of the school code.
- Whether local aliases have display-only semantics or need a unique institutional identifier. The [pilot plan](../development/plans/identity-pilot.md) proposes a membership-level display alias.
- The initial role catalog and assignment policy are [proposed in the pilot plan](../development/plans/identity-pilot.md#proposed-rbac). Later decisions include anonymous access to public events and rules for moving, canceling, or archiving event branches.
- Classification of critical operations and acceptable authorization freshness during an identity outage.
