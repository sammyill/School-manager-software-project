# Architettura e struttura della monorepo

I servizi condividono il repository e si rilasciano separatamente. La [decisione sui confini dei servizi](../decisions/0001-service-boundaries.md) spiega la scelta di NestJS, .NET e Python.

## Struttura prevista

| Percorso | Responsabilità |
| --- | --- |
| `apps/web/` | Client React per il browser. |
| `apps/mobile/` | Progetto Kotlin Multiplatform, con Android come primo client. |
| `services/identity/` | NestJS per account, autenticazione, sessioni, appartenenze agli ITS, ruoli e revoche. |
| `services/school-core/` | Monolite modulare .NET. Gestisce eventi e lezioni e applica le autorizzazioni al contesto didattico. Iscrizioni, presenze e compiti si aggiungeranno come moduli. |
| `services/ai/` | Worker Python per elaborazioni IA asincrone, quando si introduce il primo caso d’uso. |
| `contracts/` | Contratti condivisi tra client e servizi. La proposta iniziale è OpenAPI per HTTP e schemi versionati per gli eventuali messaggi asincroni. |
| `infra/compose/` | Configurazione Docker Compose, dopo il primo deploy senza container. |
| `infra/kubernetes/` | Configurazione per il futuro deploy Kubernetes su più nodi. |

I percorsi applicativi sono pianificati. Si creano insieme al codice e alla configurazione effettivi della relativa fase. Ogni componente documenta nella propria directory prerequisiti, configurazione, avvio e test. I comandi per più componenti saranno documentati quando esisterà un flusso verificato.

## Attraversare i confini tra servizi

- **Identità conosce account, ITS e ruoli.** Pubblica contratti per il ciclo di vita della sessione e per la verifica di token e permessi. L’accesso agli eventi richiede anche il contesto didattico. [Identità e sicurezza](identity-and-security.md)
- **Il nucleo didattico possiede le risorse didattiche.** Collega ogni risorsa al suo ITS e applica le regole del dominio. Nessun servizio scrive direttamente nelle tabelle possedute da un altro. [Dati e disponibilità](data-and-reliability.md)
- **L’IA riceve richieste esplicite.** In futuro il nucleo gli passerà solo i dati necessari e conserverà il risultato e la revisione umana. Un’elaborazione IA ha un ciclo di vita indipendente dalla consegna o dalle presenze.
- **Web e Android consumano lo stesso contratto pubblico.** Una modifica incompatibile richiede una strategia per i client già rilasciati. Gli errori usano codici stabili che i client traducono nella lingua scelta.

## Convenzioni di implementazione

- Mantieni le regole di prodotto nel servizio che possiede la risorsa. Condividi il contratto tra linguaggi e lascia a ogni servizio la propria implementazione.
- Per cambiare una risposta API, aggiorna il contratto e verifica i client coinvolti. Documenta le decisioni sul contratto vicino alla sua definizione.
- Se un’elaborazione futura rallenta il percorso di un’operazione interattiva, misura il carico prima di spostarla in un servizio nuovo. I processi in background sono un’opzione anche per il monolite.
- Usa [identità e sicurezza](identity-and-security.md) e [dati e disponibilità](data-and-reliability.md) per stabilire le policy da rispettare prima di introdurre nuove dipendenze o percorsi di deploy.
