# Istruzioni per gli agenti di School Manager

- Inizia da [docs/README.md](docs/README.md). Usa il suo indice per leggere i documenti pertinenti al compito e le decisioni collegate prima di modificare codice o documentazione.
- Per il perimetro di una funzionalità consulta i [requisiti](docs/product/requirements.md). Per scegliere il servizio o la cartella consulta [l’architettura della monorepo](docs/architecture/overview.md). Il [percorso di consegna](docs/development/roadmap.md) indica lo stato corrente e i collaudi attesi.
- Per login, permessi, token, dispositivi e crittografia leggi [identità e sicurezza](docs/architecture/identity-and-security.md). Per persistenza, cache, failover e deploy leggi [dati e disponibilità](docs/architecture/data-and-reliability.md).
- Usa le [decisioni architetturali](docs/decisions/README.md) per capire perché è stato scelto un approccio. Le proposte e le questioni aperte richiedono una decisione esplicita solo quando impediscono il lavoro corrente. Segnala le incongruenze rilevanti e porta avanti le parti indipendenti.
- L’archivio Open Artifact raccoglie il contesto storico. Per il prodotto corrente usa i documenti indicati nell’indice.
- Mantieni nello stesso cambiamento codice, contratto API, test, traduzioni e documentazione quando una modifica li riguarda. Aggiorna il documento che definisce la regola e rimanda a quello dalle altre pagine. Registra le modifiche architetturali nel registro delle decisioni.
- Conserva i confini tra ITS e tra servizi. Controlla autorizzazioni e invarianti lato server, anche se il client ha già limitato le azioni disponibili.
- Scopri i comandi effettivi nei file del componente che tocchi. Esegui i controlli pertinenti e indica cosa hai potuto verificare. La struttura prevista in documentazione precede gli scaffold.
