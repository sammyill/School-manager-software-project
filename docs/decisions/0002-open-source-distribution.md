# 0002 · Rilascio open source e dipendenze

Stato **Approvata per il criterio di rilascio** il 1 dicembre 2026.

## Decisione

School Manager sarà rilasciato come progetto open source e installabile da terzi. Il deploy predefinito deve poter funzionare con componenti obbligatori sotto licenze open source, senza una licenza commerciale di produzione. La licenza del codice di School Manager resta da scegliere.

## Conseguenze

- Verificare licenza e termini della versione effettivamente usata prima di aggiungere runtime, librerie, servizi, immagini o altri componenti obbligatori. Conservare gli avvisi richiesti nei rilasci.
- Per identità, `oidc-provider` e SimpleWebAuthn sono candidati MIT. Duende IdentityServer comporta condizioni separate per produzione e redistribuzione. [oidc-provider](https://github.com/panva/node-oidc-provider) · [SimpleWebAuthn](https://github.com/MasterKale/SimpleWebAuthn/blob/master/LICENSE.md) · [Licenze Duende](https://docs.duendesoftware.com/general/licensing/)
- Per la cache, i candidati sono Valkey con BSD-3-Clause o una versione di Redis con opzione AGPLv3. Il motore documentale previsto va scelto tra alternative compatibili, come CouchDB o FerretDB. MongoDB Community usa SSPL, che l’OSI non approva. [Licenza Valkey](https://github.com/valkey-io/valkey/blob/unstable/COPYING) · [Licenze Redis](https://redis.io/legal/licenses/) · [CouchDB](https://couchdb.apache.org/) · [Licenza FerretDB](https://github.com/FerretDB/FerretDB/blob/main/LICENSE) · [OSI sulla SSPL](https://opensource.org/blog/open-source-shaking-up-document-databases-setting-new-standards)
- Per la futura IA, verificare separatamente le licenze del codice, dei modelli e dei pesi necessari alla distribuzione prevista.
