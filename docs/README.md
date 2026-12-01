# Documentazione di School Manager

La monorepo ospiterà web, Android, servizi backend e configurazione di deploy. Consulta questa mappa per trovare il documento da leggere e quello da aggiornare.

| Domanda | Documento |
| --- | --- |
| Che cosa deve fare il prodotto e cosa entra nel primo rilascio? | [Requisiti e perimetro](product/requirements.md) |
| Quale componente possiede una regola, un dato o un contratto? | [Architettura e struttura della monorepo](architecture/overview.md) |
| Come funzionano login, permessi, token e dispositivi? | [Identità e sicurezza](architecture/identity-and-security.md) |
| Come sono gestiti dati, cache, aggiornamenti e guasti? | [Dati e disponibilità](architecture/data-and-reliability.md) |
| Qual è la prossima fase e come si verifica? | [Percorso di consegna](development/roadmap.md) |
| Quale scelta è stata approvata e perché? | [Registro delle decisioni](decisions/README.md) |
| Come si è arrivati al prodotto attuale? | [Archivio del prototipo](archive/README.md) |

## Come mantenere allineati i documenti

- I requisiti descrivono il comportamento atteso. L’architettura descrive responsabilità e confini. Le decisioni registrano il motivo di una scelta e le sue conseguenze. Il percorso di consegna descrive fasi e collaudi.
- Le voci indicate come aperte o proposte restano da decidere. Quando una scelta viene approvata, aggiornala nel documento pertinente e registra una decisione se cambia un confine architetturale.
- Quando cambia un comportamento, aggiorna il requisito o il contratto che lo definisce insieme alla modifica. Quando uno scaffold aggiunge comandi reali, documentali vicino al componente.
- [AGENTS.md](../AGENTS.md) è il punto di ingresso comune. [CLAUDE.md](../CLAUDE.md) e [GEMINI.md](../GEMINI.md) lo importano, così le istruzioni condivise si aggiornano in un solo punto. [Codex](https://developers.openai.com/codex/guides/agents-md) · [Claude Code](https://code.claude.com/docs/en/memory) · [Gemini CLI](https://geminicli.com/docs/cli/gemini-md/)
