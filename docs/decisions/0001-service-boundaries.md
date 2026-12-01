# 0001 · Confini dei servizi backend

Stato **Approvata** il 1 dicembre 2026.

## Contesto

Il primo rilascio richiede identità e gestione eventi per ITS autonomi. Il nucleo didattico deve poter assorbire in futuro picchi di ingressi e uscite. Il servizio identità ha un proprio ciclo di vita, mentre le elaborazioni IA hanno carichi e dipendenze diversi.

## Decisione

Usare **NestJS per identità** e **.NET per il monolite didattico**, nello stesso repository con rilasci separati. Prevedere un worker **Python per l’IA** quando viene introdotto il primo caso d’uso. I confini e i percorsi correnti sono descritti nell’[architettura](../architecture/overview.md).

L’opzione di un solo framework per i due servizi avrebbe ridotto il numero di catene di build. La scelta approvata conserva il nucleo didattico in C# e sfrutta l’ecosistema OAuth/OIDC di Node per il servizio di identità.

## Conseguenze

- Il progetto mantiene due ecosistemi backend fin dal primo rilascio e aggiunge Python quando serve l’IA.
- Le integrazioni tra servizi richiedono contratti espliciti, verifiche end-to-end e ownership dei dati.
- Più repliche o processi in background possono assorbire carichi diversi prima di introdurre nuovi confini di servizio.
