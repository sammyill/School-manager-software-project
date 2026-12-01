# Identità e sicurezza

## Responsabilità e flusso

Il servizio NestJS gestisce account, login, verifica delle credenziali, sessioni, appartenenze, ruoli e revoche. Il nucleo .NET applica i permessi alla risorsa richiesta, confrontandoli con l’ITS e con le regole della singola lezione o evento.

La direzione concordata usa WebAuthn per il login e un access token opaco associato alla chiave del client tramite DPoP. Il servizio identità rende disponibili lo stato del token e il relativo legame alla chiave via introspezione. L’API verifica la prova DPoP di ogni richiesta. Per Android si valuterà il flusso OAuth per app native con PKCE e protezione della chiave applicativa tramite Android Keystore. Passkey, codice scolastico e registrazione del dispositivo rispondono a esigenze distinte. L’appartenenza a un ITS viene verificata sul server. [OAuth per app native](https://www.rfc-editor.org/rfc/rfc8252.html) · [DPoP](https://www.rfc-editor.org/rfc/rfc9449.html) · [Android Keystore](https://developer.android.com/privacy-and-security/keystore)

## Guasto del servizio identità

| Classe di operazione | Comportamento |
| --- | --- |
| Critica | Richiede una verifica online aggiornata di sessione e permessi. Se la verifica è indisponibile, il nucleo blocca l’operazione e segnala un errore temporaneo. |
| Ordinaria | Può proseguire se lo stato del token è stato verificato e la copia disponibile rientra nella finestra concordata. La prova DPoP va ancora verificata. Senza uno stato verificabile, l’operazione attende il ripristino. |
| Nuovo login o rinnovo | Richiede un’istanza del servizio identità raggiungibile. |

Una cache di introspezione permette di ridurre il traffico verso identità. Il limite di validità si applica al minimo tra la scadenza del token e la finestra della cache. Durata dei token, revoca e politica della cache sono decisioni collegate. [Introspezione OAuth](https://www.rfc-editor.org/rfc/rfc7662.html) · [Dati e disponibilità](data-and-reliability.md)

## Crittografia e rilascio

- Usare TLS per i collegamenti rilevanti e validare il supporto allo scambio di chiavi ibrido classico e post-quantistico nelle connessioni effettive. Negoziazione del trasporto, firma delle credenziali e protezione dei dati a riposo richiedono scelte e collaudi propri. [TLS ibrido](https://datatracker.ietf.org/doc/html/rfc10024)
- Valutare mTLS per servizi o terminali amministrati con un processo di rilascio, rotazione e revoca delle credenziali. Il riconoscimento di una persona tramite passkey e la registrazione di un preciso terminale sono due verifiche distinte. [OAuth mTLS](https://www.rfc-editor.org/rfc/rfc8705.html)
- Se viene introdotta la chat, progettare la cifratura end-to-end con gestione delle chiavi separata dal login. La scelta del protocollo e la compatibilità post-quantistica di quel flusso sono ancora aperte. [MLS](https://www.rfc-editor.org/rfc/rfc9420.html)
- Usare implementazioni di protocollo verificabili e compatibili con il [rilascio open source](../decisions/0002-open-source-distribution.md). Evitare credenziali reali o token in esempi, documentazione, dati di test e log.

## Scelte da chiudere

- Durata degli access e refresh token, finestra della cache, criteri di revoca e classificazione delle operazioni. L’ipotesi discussa di un access token da una o due ore è da valutare.
- Flusso di registrazione e invito, uso del codice ITS, recupero account, iscrizione e revoca dei dispositivi gestiti.
- Librerie e versioni definitive per l’intero flusso opaco con DPoP, con prova su web e Android. Strategia mTLS, criteri TLS ibrido e compatibilità in caso di client non idoneo.
