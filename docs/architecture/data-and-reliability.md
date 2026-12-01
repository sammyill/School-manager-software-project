# Dati e disponibilità

## Persistenza

| Strumento | Responsabilità |
| --- | --- |
| **PostgreSQL** | Fonte autorevole per account, appartenenze, ruoli, sessioni e revoche nel dominio identità. Fonte autorevole per eventi e, nelle fasi successive, iscrizioni, presenze, compiti e consegne nel dominio didattico. Ogni servizio possiede i propri dati e le proprie migrazioni. |
| **Redis o motore compatibile** | Cache e distribuzione di aggiornamenti in tempo reale. Da valutare come memoria a breve durata per token opachi e prove anti-riuso. Se lo si mette sul percorso di autenticazione, il suo failover e la sua policy di espulsione entrano nel collaudo di quel percorso. |
| **Database documentale** | Da integrare nella fondazione, anche se il primo rilascio non espone ancora funzionalità documentali. Un possibile primo caso è la persistenza di preferenze di visualizzazione per ITS. La scelta del motore segue i criteri del [rilascio open source](../decisions/0002-open-source-distribution.md). |

Il modello applicativo è multi-ITS. Resta aperto se usare tabelle condivise, schemi o database separati per istituto. È una scelta distinta dalla proprietà delle tabelle tra servizi. Ogni scelta va collaudata su accessi incrociati e ripristino dei dati.

## Carico e guasti

- Il picco atteso è la registrazione degli ingressi. Nella fase presenze, la conferma arriva dopo la transazione. Un nuovo tentativo dopo un timeout deve restituire lo stesso esito per la stessa operazione. Ingressi, uscite e nuovi intervalli effettivi rimangono distinguibili.
- Notifiche, aggiornamenti delle viste ed elaborazioni IA possono partire dopo la conferma. Se una pubblicazione deve sopravvivere a un guasto tra la scrittura e l’invio, valuta una coda persistente o una transactional outbox.
- Identità e nucleo didattico potranno eseguire più repliche su nodi diversi. Le istanze di identità usano lo stesso emittente logico e uno stato condiviso e coerente. Il failover dei database deve mantenere un solo primario abilitato alla scrittura.
- La disponibilità dipende anche da rete, bilanciamento, database e capacità residua. Misura durata dell’interruzione e operazioni confermate preservate quando si perde un nodo o un primario. Obiettivi di disponibilità e perdita accettabile dei dati sono ancora da definire. [Replica PostgreSQL](https://www.postgresql.org/docs/current/warm-standby.html) · [Distribuzione delle repliche Kubernetes](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/)

## Percorso di deploy

1. **Primo deploy senza Docker.** Versionare prerequisiti, configurazione, migrazioni e controlli di salute dei servizi effettivi.
2. **Docker Compose.** Rendere riproducibili l’ambiente di test e il deploy coordinato di applicazioni e dipendenze.
3. **Kubernetes su più nodi.** Separare i rilasci dei servizi, distribuire le repliche su domini di guasto distinti e provare aggiornamenti progressivi, failover e ripristino con carico. Le migrazioni devono poter convivere con le versioni dell’applicazione che si sovrappongono durante un rilascio. [Compose in produzione](https://docs.docker.com/compose/how-tos/production/) · [Deployments Kubernetes](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)
