# Requisiti di prodotto

## Istituti e utenti

School Manager è una piattaforma condivisa da più istituti autonomi. Il primo contesto di adozione sono gli ITS delle Marche. Ogni ITS gestisce i propri utenti, ruoli ed eventi e può comprendere più scuole. Il server applica i confini tra ITS anche quando una persona ha accesso a più contesti. Il permesso per agire in un contesto dipende dall’appartenenza, dal ruolo e dalla risorsa coinvolta.

## Primo rilascio

- **Client.** Applicazione web in React e app Android in Kotlin Multiplatform. Il percorso mobile tiene conto del futuro client iOS.
- **Identità.** Registrazione e login gestiti da School Manager. Dopo l’accesso, l’utente opera nel contesto di un ITS a cui appartiene.
- **Eventi.** Visualizzazione, creazione e modifica dei rami e degli eventi per gli utenti autorizzati. La struttura è un albero senza profondità fissa. Ogni ramo contiene rami o eventi. Una foglia rappresenta un singolo evento con data, orario e fuso.
- **Visibilità.** Un nodo può essere pubblico (`OPEN`), riservato (`CLOSED`) o ereditato (`INHERIT`). Il nodo ereditato segue l’antenato con la regola esplicita più vicina. Una regola esplicita del discendente può sostituire quella ereditata.
- **Lingue.** Italiano e inglese su web e Android, inclusi il login, le azioni, gli errori e la presentazione di date e orari. La traduzione dei testi scritti dagli organizzatori ha un perimetro distinto.

## Evoluzione prevista

- **Iscrizioni e presenze.** L’iscrizione registra la partecipazione attesa. Ingressi e uscite registrano la presenza effettiva. Se l’evento richiede un’iscrizione anticipata, il check-in accetta solo iscrizioni approvate. Più intervalli di presenza effettivi sono possibili per la stessa persona. Correzioni e revisioni mantengono una traccia verificabile.
- **Calendari, notifiche e pianificazione.** Calendario personale, esplorazione degli eventi accessibili, generazione ricorrente di singole lezioni e notifiche. Le regole di dettaglio della [specifica iniziale](../archive/School_Manager_Starter_Spec_v1.0.md) sono un riferimento da riallineare al modello multi-ITS prima dell’implementazione.
- **Compiti e IA.** Compiti, consegne e flussi di revisione. L’IA può supportare feedback, analisi dell’andamento e proposte di correzione. Consegna originale, proposta automatica e decisione umana devono essere distinguibili.
- **Funzioni mobile successive.** iOS e verifica dell’interazione NFC adatta ai dispositivi previsti. Un’eventuale chat segue il percorso di progettazione della cifratura end-to-end.

## Scelte di prodotto aperte

- Registrazione pubblica o su invito e procedura per assegnare l’appartenenza a un ITS. Restano da definire il ruolo del codice scolastico e il recupero dell’account.
- Azioni e ruoli ammessi nella prima versione, accesso anonimo iniziale agli eventi pubblici e regola effettiva per una radice lasciata su `INHERIT`.
- Regole per annullare, archiviare, eliminare o spostare eventi e rami. Considerare gli effetti sui discendenti e sugli utenti che ne avevano accesso.
- Individuazione delle operazioni critiche e finestra accettabile per le operazioni ordinarie durante un guasto di identità.
