# 0002 · Open-source distribution

**Status** · Accepted, 1 December 2026. Project license selection is open.

## Decision

Release School Manager as an open-source project that third parties can install. The default deployment must work with mandatory open-source dependencies and without a commercial production license.

## Consequences

- Check the exact version's license and terms before adding required runtimes, libraries, services, or images. Preserve the notices required for distribution.
- `oidc-provider` and SimpleWebAuthn are MIT-licensed identity candidates. Duende IdentityServer has separate production and redistribution terms. [oidc-provider](https://github.com/panva/node-oidc-provider) · [SimpleWebAuthn](https://github.com/MasterKale/SimpleWebAuthn/blob/master/LICENSE.md) · [Duende licensing](https://docs.duendesoftware.com/general/licensing/)
- Cache candidates include Valkey under BSD-3-Clause and a Redis version with an AGPLv3 option. Document store candidates include CouchDB and FerretDB. MongoDB Community uses SSPL, which the OSI has not approved. [Valkey license](https://github.com/valkey-io/valkey/blob/unstable/COPYING) · [Redis licenses](https://redis.io/legal/licenses/) · [CouchDB](https://couchdb.apache.org/) · [FerretDB license](https://github.com/FerretDB/FerretDB/blob/main/LICENSE) · [OSI on SSPL](https://opensource.org/blog/open-source-shaking-up-document-databases-setting-new-standards)
- Check the licenses of AI code, models, and weights for the intended distribution when the AI service is introduced.
