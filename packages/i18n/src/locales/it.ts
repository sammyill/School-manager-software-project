import type { TranslationDictionary } from './en';

export const it: TranslationDictionary = {
  // Brand & common
  'app.brand': 'School Manager',
  'app.web.portalBadge': 'Portale Utenti e Istituti',
  'app.admin.portalBadge': 'Amministrazione Piattaforma',
  'common.loading': 'Caricamento…',
  'common.save': 'Salva modifiche',
  'common.cancel': 'Annulla',
  'common.close': 'Chiudi',
  'common.create': 'Crea',
  'common.edit': 'Modifica',
  'common.refresh': 'Aggiorna',
  'common.signOut': 'Esci',
  'common.email': 'Email',
  'common.password': 'Password',
  'common.displayName': 'Nome completo',
  'common.status': 'Stato',
  'common.roles': 'Ruoli',
  'common.actions': 'Azioni',
  'common.institution': 'Istituto',
  'common.localAlias': 'Alias locale',
  'common.localAliasOptional': 'Alias locale (opzionale)',
  'common.note': 'Nota',
  'common.noteOptional': 'Nota (opzionale)',
  'common.none': 'Nessuno',
  'common.all': 'Tutti',
  'common.createdAt': 'Creato il',
  'common.reviewedAt': 'Revisionato il',
  'common.language': 'Lingua',
  'common.language.it': 'Italiano',
  'common.language.en': 'English',

  // Status labels
  'status.ACTIVE': 'Attivo',
  'status.SUSPENDED': 'Sospeso',
  'status.PENDING': 'In attesa',
  'status.APPROVED': 'Approvata',
  'status.REJECTED': 'Rifiutata',
  'status.CANCELLED': 'Annullata',

  // Role labels
  'role.system_admin': 'Amministratore di sistema',
  'role.institution_admin': 'Amministratore di istituto',
  'role.teacher': 'Docente',
  'role.student': 'Studente',

  // Auth screens
  'auth.signInTitle': 'Accedi a School Manager',
  'auth.signInSubtitle': 'Consulta i tuoi istituti, i tuoi ruoli e le tue richieste di associazione.',
  'auth.signInSubmit': 'Accedi',
  'auth.registerTitle': 'Crea un account',
  'auth.registerSubtitle':
    'Registrati senza permessi iniziali e richiedi l’associazione a uno o più istituti ITS.',
  'auth.registerSubmit': 'Registrati',
  'auth.tabSignIn': 'Accedi',
  'auth.tabRegister': 'Registrati',
  'auth.passwordHint': 'Minimo 8 caratteri',
  'auth.adminSignInTitle': 'Accesso Amministrazione Piattaforma',
  'auth.adminSignInSubtitle':
    'Portale dedicato agli Amministratori di sistema. Gli account di istituto non possono accedere qui.',
  'auth.adminSignInSubmit': 'Accedi come Amministratore di sistema',
  'auth.devHintTitle': 'Account fixture di sviluppo locale',
  'auth.devHintBody':
    'In sviluppo locale con fixture abilitate, gli account di test usano @dev.schoolmanager.local (vedi services/identity/README.md).',

  // Web portal navigation & overview
  'web.nav.overview': 'I miei Istituti',
  'web.nav.requests': 'Elenco ITS e Richieste',
  'web.nav.institutionAdmin': 'Gestione Istituto',
  'web.overview.title': 'I tuoi Istituti e Ruoli',
  'web.overview.selectInstitution': 'Istituto selezionato',
  'web.overview.aliasLabel': 'Alias locale in questo istituto',
  'web.overview.rolesLabel': 'Ruoli assegnati',
  'web.overview.permissionsLabel': 'Permessi effettivi',
  'web.overview.platformNoticeTitle': 'Ruolo di amministratore di piattaforma rilevato',
  'web.overview.platformNoticeBody':
    'Il tuo account possiede il ruolo di Amministratore di sistema. Usa il portale dedicato Amministrazione Piattaforma (apps/admin) per gestire istituti, account globali e governance.',
  'web.overview.emptyTitle': 'Nessun istituto associato',
  'web.overview.emptyBody':
    'Il tuo account è attivo ma non ha ancora permessi in alcun istituto. Sfoglia gli ITS attivi e invia una richiesta per iniziare.',
  'web.overview.emptyCta': 'Sfoglia gli ITS attivi',

  // Web portal: public ITS directory & membership requests
  'web.requests.directoryTitle': 'Richiedi associazione a un istituto ITS',
  'web.requests.directorySubtitle':
    'Seleziona un istituto attivo e il ruolo richiesto. Il ruolo verrà assegnato solo dopo l’approvazione autorizzata.',
  'web.requests.targetRole': 'Ruolo richiesto',
  'web.requests.submit': 'Invia richiesta',
  'web.requests.submittedSuccess': 'Richiesta inviata ed in attesa di approvazione.',
  'web.requests.noActiveInstitutions': 'Nessun istituto attivo disponibile al momento.',
  'web.requests.myRequestsTitle': 'Le mie richieste di associazione',
  'web.requests.emptyTitle': 'Nessuna richiesta inviata',
  'web.requests.emptyBody': 'Non hai ancora inviato richieste di associazione.',
  'web.requests.cancelButton': 'Annulla richiesta',
  'web.requests.cancelledSuccess': 'Richiesta annullata.',
  'web.requests.rejectionReason': 'Motivazione',

  // Web portal: Institution Admin
  'web.instAdmin.title': 'Amministrazione Istituto',
  'web.instAdmin.subtitle':
    'Gestisci membri, ruoli e richieste in attesa esclusivamente nell’istituto selezionato.',
  'web.instAdmin.membersTab': 'Membri',
  'web.instAdmin.requestsTab': 'Richieste in attesa',
  'web.instAdmin.addMemberTitle': 'Aggiungi o associa membro per email',
  'web.instAdmin.addMemberHelp':
    'Inserisci un’email esatta. Se l’utente ha già un account School Manager, l’associazione è immediata senza modificare la sua password né mostrare altri istituti. Per una nuova email inserisci anche nome completo e password iniziale.',
  'web.instAdmin.initialPassword': 'Password iniziale (solo per nuovi account)',
  'web.instAdmin.displayNameOptional': 'Nome completo (solo per nuovi account)',
  'web.instAdmin.addMemberSubmit': 'Aggiungi membro',
  'web.instAdmin.memberAdded': 'Membro aggiunto all’istituto.',
  'web.instAdmin.memberUpdated': 'Membro aggiornato.',
  'web.instAdmin.editMemberTitle': 'Modifica membro',
  'web.instAdmin.noMembers': 'Nessun membro presente in questo istituto.',
  'web.instAdmin.noRequests': 'Nessuna richiesta trovata per questo filtro.',
  'web.instAdmin.approve': 'Approva',
  'web.instAdmin.reject': 'Rifiuta',
  'web.instAdmin.rejectPrompt': 'Motivazione del rifiuto (opzionale)',
  'web.instAdmin.requestApproved': 'Richiesta approvata e ruolo assegnato.',
  'web.instAdmin.requestRejected': 'Richiesta rifiutata.',

  // Admin portal navigation & sections
  'admin.nav.institutions': 'Istituti',
  'admin.nav.accounts': 'Account',
  'admin.nav.requests': 'Richieste Admin',
  'admin.nav.audit': 'Audit Log',

  // Admin portal: Institutions
  'admin.institutions.title': 'Istituti ITS',
  'admin.institutions.subtitle':
    'Crea e gestisci gli istituti ITS autonomi e nomina o revoca i rispettivi Amministratori di istituto.',
  'admin.institutions.createTitle': 'Crea istituto',
  'admin.institutions.name': 'Nome istituto',
  'admin.institutions.slug': 'Slug URL',
  'admin.institutions.slugHelp': 'Lettere minuscole, numeri e trattini (es. its-marche-tech)',
  'admin.institutions.created': 'Istituto creato.',
  'admin.institutions.updated': 'Istituto aggiornato.',
  'admin.institutions.manageAdmins': 'Gestisci admin',
  'admin.institutions.suspend': 'Sospendi',
  'admin.institutions.activate': 'Riattiva',
  'admin.institutions.adminsModalTitle': 'Amministratori di istituto',
  'admin.institutions.appointEmail': 'Email di un account esistente da nominare',
  'admin.institutions.appointSubmit': 'Nomina Amministratore di istituto',
  'admin.institutions.appointed': 'Amministratore di istituto nominato.',
  'admin.institutions.revokeAdmin': 'Revoca ruolo admin',
  'admin.institutions.revoked': 'Ruolo Amministratore di istituto revocato.',
  'admin.institutions.noAdmins': 'Nessun Amministratore di istituto assegnato.',
  'admin.institutions.empty': 'Nessun istituto presente.',

  // Admin portal: Accounts
  'admin.accounts.title': 'Account di piattaforma',
  'admin.accounts.subtitle':
    'Crea account globali, gestisci lo stato degli account e assegna o revoca il ruolo di Amministratore di sistema.',
  'admin.accounts.createTitle': 'Crea account',
  'admin.accounts.grantSysAdminCheckbox': 'Assegna ruolo Amministratore di sistema',
  'admin.accounts.created': 'Account creato.',
  'admin.accounts.updated': 'Account aggiornato.',
  'admin.accounts.grantSysAdmin': 'Assegna System Admin',
  'admin.accounts.revokeSysAdmin': 'Revoca System Admin',
  'admin.accounts.suspend': 'Sospendi',
  'admin.accounts.activate': 'Riattiva',
  'admin.accounts.empty': 'Nessun account presente.',

  // Admin portal: Institution Admin requests
  'admin.requests.title': 'Richieste Amministratore di istituto',
  'admin.requests.subtitle':
    'Revisiona le richieste per il ruolo institution_admin. Le richieste docente e studente sono gestite dai singoli istituti.',
  'admin.requests.empty': 'Nessuna richiesta institution_admin corrisponde al filtro.',
  'admin.requests.approved': 'Richiesta Amministratore di istituto approvata.',
  'admin.requests.rejected': 'Richiesta Amministratore di istituto rifiutata.',

  // Admin portal: Audit Log
  'admin.audit.title': 'Audit Log',
  'admin.audit.subtitle':
    'Registro immutabile delle operazioni amministrative di piattaforma e di istituto.',
  'admin.audit.scope': 'Ambito',
  'admin.audit.scope.platform': 'Piattaforma',
  'admin.audit.scope.institution': 'Istituto',
  'admin.audit.action': 'Azione',
  'admin.audit.actor': 'Attore',
  'admin.audit.target': 'Oggetto',
  'admin.audit.details': 'Metadati',
  'admin.audit.empty': 'Nessuna voce di audit trovata.',

  // Stable API error code mappings (mirrors contracts/identity/openapi.yaml)
  'error.VALIDATION_ERROR': 'Controlla i campi inseriti e riprova.',
  'error.INVALID_CREDENTIALS': 'Email o password non valide.',
  'error.ACCOUNT_SUSPENDED': 'Questo account è attualmente sospeso.',
  'error.FIXTURE_AUTH_DISABLED':
    'L’autenticazione con gli account fixture di sviluppo è disabilitata in questo ambiente.',
  'error.UNAUTHENTICATED': 'Effettua l’accesso per continuare.',
  'error.SESSION_EXPIRED': 'La tua sessione è scaduta. Effettua nuovamente l’accesso.',
  'error.SESSION_AUDIENCE_MISMATCH':
    'Questa sessione appartiene a un altro portale e non può accedere a questa risorsa.',
  'error.PLATFORM_ROLE_REQUIRED':
    'È richiesto il ruolo di Amministratore di sistema per accedere a questo portale.',
  'error.INSTITUTION_ACCESS_DENIED':
    'Non disponi dei permessi necessari per accedere a questo istituto.',
  'error.INSTITUTION_SCOPE_REQUIRED':
    'Questa richiesta deve essere gestita da un amministratore dell’istituto di destinazione.',
  'error.MEMBERSHIP_SUSPENDED': 'La tua membership o l’istituto sono attualmente sospesi.',
  'error.EMAIL_ALREADY_EXISTS': 'Esiste già un account registrato con questa email.',
  'error.INSTITUTION_SLUG_CONFLICT': 'Esiste già un istituto con questo slug.',
  'error.INSTITUTION_SUSPENDED': 'Questo istituto è attualmente sospeso.',
  'error.ROLE_ALREADY_ASSIGNED': 'Questo ruolo è già assegnato nell’istituto selezionato.',
  'error.DUPLICATE_PENDING_REQUEST':
    'Esiste già una richiesta in attesa per questo istituto e questo ruolo.',
  'error.REQUEST_NOT_PENDING': 'Questa richiesta non è più in stato di attesa.',
  'error.LAST_SYSTEM_ADMIN_GUARD':
    'Impossibile sospendere o rimuovere il ruolo all’ultimo Amministratore di sistema attivo.',
  'error.LAST_INSTITUTION_ADMIN_GUARD':
    'Impossibile lasciare un istituto attivo senza almeno un Amministratore di istituto attivo.',
  'error.ACCOUNT_PROVISIONING_DETAILS_REQUIRED':
    'Nessun account esistente corrisponde a questa email. Inserisci nome completo e password iniziale (minimo 8 caratteri) per crearlo.',
  'error.NOT_FOUND': 'La risorsa richiesta non è stata trovata.',
  'error.INTERNAL_SERVER_ERROR': 'Si è verificato un errore imprevisto del server. Riprova.',
  'error.NETWORK_ERROR':
    'Impossibile contattare il servizio di identità. Verifica che il server sia avviato e riprova.',
};
