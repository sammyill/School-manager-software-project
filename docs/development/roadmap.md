# Percorso di consegna

I criteri di collaudo descrivono risultati attesi. I comandi di avvio e test verranno documentati insieme ai componenti che li forniscono. Al momento è disponibile il [prototipo storico](../archive/README.md).

## Fondazione della monorepo

- Creare gli entry point di NestJS e .NET e i progetti React e Kotlin Multiplatform per Android nei [percorsi previsti](../architecture/overview.md).
- Definire le configurazioni, le migrazioni e i contratti minimi del primo flusso. Integrare PostgreSQL, la dipendenza per la cache e il motore documentale secondo le [decisioni su dati e deploy](../architecture/data-and-reliability.md).
- Verificare che ogni applicazione sia avviabile e testabile dal proprio percorso. Documentare una procedura riproducibile per avviare insieme i componenti del flusso.

## Primo rilascio

Realizzare [identità](../architecture/identity-and-security.md) e [gestione eventi](../product/requirements.md#primo-rilascio) su React e Android. Il primo flusso integrato parte dal login, passa per la selezione del contesto ITS e arriva alla lettura e modifica di un evento autorizzato.

| Area | Criteri di collaudo |
| --- | --- |
| Identità | Login su web e Android. Il caso con passkey e DPoP verifica emissione del token opaco, uso con la chiave associata, rifiuto con una chiave diversa e revoca. |
| Confini tra ITS | Un docente modifica una lezione del proprio ITS. La stessa azione su una lezione riservata di un altro ITS viene respinta dal server. |
| Albero e visibilità | Un evento eredita la regola dell’antenato esplicito più vicino. Una regola esplicita sul discendente può sostituirla. Testare anche la politica scelta per la radice. |
| Lingue | I flussi di accesso ed eventi funzionano in italiano e inglese su entrambi i client. Verificare anche errori, date e orari. |
| Operatività | Il primo deploy segue la procedura senza container. Le azioni critiche vengono bloccate quando identità non è raggiungibile. Le azioni ordinarie rispettano la finestra di verifica concordata. |

## Fasi successive

Estendere il nucleo con iscrizioni e presenze, quindi compiti, consegne e flussi di revisione. Aggiungere il worker Python con il primo caso d’uso IA approvato. Le altre funzionalità previste sono nei [requisiti](../product/requirements.md#evoluzione-prevista). Il [percorso infrastrutturale](../architecture/data-and-reliability.md#percorso-di-deploy) descrive il passaggio a Compose e poi a Kubernetes.
