# Identity and security

**Scope** · Accounts, memberships, RBAC catalog, session audiences, authentication, outage behavior, and cryptography.
**Last aligned** · 14 December 2026.

## Accounts, memberships, and roles

NestJS owns account registration, authentication, sessions, and revocation. An account can belong to several ITS institutions through separate memberships, each with its own local identity or alias and institution roles. Institutions control role assignments in their own scope. Identity persists those assignments and enforces the scope of any role change.

System administrators are identified by a platform role (`system_admin`) separate from institution membership and authenticate through the dedicated `apps/admin/` portal using a separate `platform_admin` session audience (`sm_admin_session` cookie). Platform administrators manage institutions, platform accounts, platform roles, and `institution_admin` appointments/approvals, while institution administrators (`institution_admin`) manage internal memberships, roles (`student`, `teacher`, `institution_admin`), and pending membership requests within their own institution without browsing global accounts. Regular users (`user_portal` via `sm_session` cookie; `mobile` via `Authorization: Bearer`) may self-register with zero permissions and request membership in active institutions, receiving roles only upon authorized approval. See [Decision 0004](../decisions/0004-shared-institution-database-and-admin-portal.md). The .NET core will apply institution permissions to individual lessons or events when those resources enter the product.

## Authentication

The agreed target is WebAuthn for sign-in and opaque access tokens bound to a client key with DPoP. Identity exposes token status and the key binding through introspection. Protected APIs check the DPoP proof. For Android, evaluate an OAuth native-app flow with PKCE and an application key protected by Android Keystore. Passkeys, the school code, and managed-device registration serve distinct purposes. Account credentials and institution membership are verified by the server. [OAuth for native apps](https://www.rfc-editor.org/rfc/rfc8252.html) · [DPoP](https://www.rfc-editor.org/rfc/rfc9449.html) · [Android Keystore](https://developer.android.com/privacy-and-security/keystore)

Synthetic passwords are enabled only by the explicit local development configuration. The [development fixture policy](data-and-reliability.md#development-fixtures) governs seeding and startup. During the local pilot, opaque server-side database sessions back `user_portal`, `platform_admin`, and `mobile` audiences until WebAuthn and DPoP land; see [known structural limitations](../development/known-limitations.md).

## Identity outage

| Operation | Behavior |
| --- | --- |
| Critical | Requires fresh online session and permission verification. If verification is unavailable, the service blocks the operation and reports a temporary error. |
| Ordinary | May proceed with previously verified token state within the agreed window. The API still verifies DPoP. An operation with unverifiable state waits for recovery. |
| New sign-in or refresh | Requires a reachable identity instance. |

For a cached introspection result, use the earlier of the token expiry and cache deadline. Token lifetime, revocation, and cache policy must be reviewed together. [OAuth introspection](https://www.rfc-editor.org/rfc/rfc7662.html)

## Cryptography

- Use TLS for relevant connections. Verify support for classical and post-quantum hybrid key exchange on the actual connections. Transport negotiation, credential signatures, and protection at rest each need their own choices and tests. [Hybrid TLS key exchange](https://datatracker.ietf.org/doc/html/rfc10024)
- Evaluate mTLS for services or managed terminals after defining enrollment, rotation, and revocation. Authenticating a person with a passkey and identifying a particular managed terminal are separate checks. [OAuth mTLS](https://www.rfc-editor.org/rfc/rfc8705.html)
- A future end-to-end encrypted chat needs its own key management. Confirm the messaging protocol and post-quantum requirements when planning it. [MLS](https://www.rfc-editor.org/rfc/rfc9420.html)
- Use reviewed protocol implementations with licenses compatible with [open-source distribution](../decisions/0002-open-source-distribution.md). Keep real credentials and tokens out of examples, fixtures, and logs.

## Open choices

Pending security and authentication decisions (WebAuthn/DPoP library choices, token lifetimes, outage cache windows, email verification, user-consent invitations, recovery, live admin CLI provisioning, hybrid TLS fallback, and mTLS) are tracked centrally in [open decisions](../development/open-decisions.md).
