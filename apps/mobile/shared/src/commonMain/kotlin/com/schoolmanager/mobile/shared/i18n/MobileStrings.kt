package com.schoolmanager.mobile.shared.i18n

enum class MobileLocale(val code: String) {
    IT("it"),
    EN("en"),
}

object MobileStrings {
    private val en: Map<String, String> = mapOf(
        // Brand & common
        "app.brand" to "School Manager",
        "common.loading" to "Loading…",
        "common.refresh" to "Refresh",
        "common.signOut" to "Sign out",
        "common.email" to "Email",
        "common.password" to "Password",
        "common.displayName" to "Full name",
        "common.institution" to "Institution",
        "common.status" to "Status",
        "common.roles" to "Roles",
        "common.localAlias" to "Local display alias",
        "common.localAliasOptional" to "Local display alias (optional)",
        "common.noteOptional" to "Note (optional)",
        "common.none" to "None",
        "common.language" to "Language",

        // Statuses
        "status.ACTIVE" to "Active",
        "status.SUSPENDED" to "Suspended",
        "status.PENDING" to "Pending",
        "status.APPROVED" to "Approved",
        "status.REJECTED" to "Rejected",
        "status.CANCELLED" to "Cancelled",

        // Roles
        "role.system_admin" to "System Administrator",
        "role.institution_admin" to "Institution Administrator",
        "role.teacher" to "Teacher",
        "role.student" to "Student",

        // Auth
        "auth.tabSignIn" to "Sign in",
        "auth.tabRegister" to "Register",
        "auth.signInTitle" to "Sign in to School Manager",
        "auth.signInSubtitle" to "View your ITS institutions, roles, and membership requests.",
        "auth.signInSubmit" to "Sign in",
        "auth.registerTitle" to "Create an account",
        "auth.registerSubtitle" to "Register with zero initial permissions, then request membership in active ITS institutions.",
        "auth.registerSubmit" to "Create account",
        "auth.passwordHint" to "Minimum 8 characters",
        "auth.devHint" to "Local emulator connects to http://10.0.2.2:4300/api/v1 (dev fixture accounts use @dev.schoolmanager.local).",

        // Navigation & Overview
        "nav.overview" to "Institutions",
        "nav.requests" to "Requests",
        "overview.title" to "My Institutions & Roles",
        "overview.selectInstitution" to "Selected institution",
        "overview.aliasLabel" to "Local alias",
        "overview.rolesLabel" to "Assigned roles",
        "overview.permissionsLabel" to "Effective permissions",
        "overview.platformNoticeTitle" to "Platform role detected",
        "overview.platformNoticeBody" to "Your account holds the System Administrator platform role. Platform administration is web-only via the dedicated admin portal (apps/admin).",
        "overview.emptyTitle" to "No institution memberships yet",
        "overview.emptyBody" to "Your account is active with zero institution permissions. Browse active ITS institutions and request a role to get started.",
        "overview.emptyCta" to "Browse active ITS institutions",

        // Requests
        "requests.formTitle" to "Request membership in an ITS",
        "requests.formSubtitle" to "Choose an active institution and target role. Roles are assigned upon authorized approval.",
        "requests.targetRole" to "Requested role",
        "requests.submit" to "Submit request",
        "requests.submittedSuccess" to "Membership request submitted and awaiting review.",
        "requests.noInstitutions" to "No active institutions are currently available.",
        "requests.listTitle" to "My membership requests",
        "requests.emptyTitle" to "No membership requests",
        "requests.emptyBody" to "You have not submitted any membership requests yet.",
        "requests.cancel" to "Cancel request",
        "requests.cancelledSuccess" to "Membership request cancelled.",
        "requests.rejectionReason" to "Reason",

        // Stable OpenAPI error codes (22 + NETWORK_ERROR)
        "error.VALIDATION_ERROR" to "Please check the entered fields and try again.",
        "error.INVALID_CREDENTIALS" to "Invalid email or password.",
        "error.ACCOUNT_SUSPENDED" to "This account is suspended.",
        "error.FIXTURE_AUTH_DISABLED" to "Development fixture authentication is disabled in this environment.",
        "error.UNAUTHENTICATED" to "Please sign in to continue.",
        "error.SESSION_EXPIRED" to "Your session has expired. Please sign in again.",
        "error.SESSION_AUDIENCE_MISMATCH" to "This session is not permitted to access this resource.",
        "error.PLATFORM_ROLE_REQUIRED" to "A System Administrator role is required for this resource.",
        "error.INSTITUTION_ACCESS_DENIED" to "You do not have permission to access this institution.",
        "error.INSTITUTION_SCOPE_REQUIRED" to "This request must be reviewed by an administrator of the target institution.",
        "error.MEMBERSHIP_SUSPENDED" to "Your membership or institution is currently suspended.",
        "error.EMAIL_ALREADY_EXISTS" to "An account with this email address already exists.",
        "error.INSTITUTION_SLUG_CONFLICT" to "An institution with this slug already exists.",
        "error.INSTITUTION_SUSPENDED" to "This institution is currently suspended.",
        "error.ROLE_ALREADY_ASSIGNED" to "This role is already assigned in the selected institution.",
        "error.DUPLICATE_PENDING_REQUEST" to "A pending request for this institution and role already exists.",
        "error.REQUEST_NOT_PENDING" to "This request is no longer pending.",
        "error.LAST_SYSTEM_ADMIN_GUARD" to "Cannot suspend or demote the last active System Administrator.",
        "error.LAST_INSTITUTION_ADMIN_GUARD" to "Cannot leave an active institution without an active Institution Administrator.",
        "error.ACCOUNT_PROVISIONING_DETAILS_REQUIRED" to "Full name and initial password are required for new accounts.",
        "error.NOT_FOUND" to "The requested resource was not found.",
        "error.INTERNAL_SERVER_ERROR" to "An unexpected server error occurred. Please try again.",
        "error.NETWORK_ERROR" to "Unable to reach the identity service. Verify the server is running and try again.",
    )

    private val it: Map<String, String> = mapOf(
        // Brand & common
        "app.brand" to "School Manager",
        "common.loading" to "Caricamento…",
        "common.refresh" to "Aggiorna",
        "common.signOut" to "Esci",
        "common.email" to "Email",
        "common.password" to "Password",
        "common.displayName" to "Nome completo",
        "common.institution" to "Istituto",
        "common.status" to "Stato",
        "common.roles" to "Ruoli",
        "common.localAlias" to "Alias locale",
        "common.localAliasOptional" to "Alias locale (opzionale)",
        "common.noteOptional" to "Nota (opzionale)",
        "common.none" to "Nessuno",
        "common.language" to "Lingua",

        // Statuses
        "status.ACTIVE" to "Attivo",
        "status.SUSPENDED" to "Sospeso",
        "status.PENDING" to "In attesa",
        "status.APPROVED" to "Approvata",
        "status.REJECTED" to "Rifiutata",
        "status.CANCELLED" to "Annullata",

        // Roles
        "role.system_admin" to "Amministratore di sistema",
        "role.institution_admin" to "Amministratore di istituto",
        "role.teacher" to "Docente",
        "role.student" to "Studente",

        // Auth
        "auth.tabSignIn" to "Accedi",
        "auth.tabRegister" to "Registrati",
        "auth.signInTitle" to "Accedi a School Manager",
        "auth.signInSubtitle" to "Consulta i tuoi istituti ITS, i ruoli e le richieste di associazione.",
        "auth.signInSubmit" to "Accedi",
        "auth.registerTitle" to "Crea un account",
        "auth.registerSubtitle" to "Registrati senza permessi iniziali e richiedi l’associazione agli istituti ITS attivi.",
        "auth.registerSubmit" to "Registrati",
        "auth.passwordHint" to "Minimo 8 caratteri",
        "auth.devHint" to "L’emulatore locale si collega a http://10.0.2.2:4300/api/v1 (gli account fixture usano @dev.schoolmanager.local).",

        // Navigation & Overview
        "nav.overview" to "Istituti",
        "nav.requests" to "Richieste",
        "overview.title" to "I miei Istituti e Ruoli",
        "overview.selectInstitution" to "Istituto selezionato",
        "overview.aliasLabel" to "Alias locale",
        "overview.rolesLabel" to "Ruoli assegnati",
        "overview.permissionsLabel" to "Permessi effettivi",
        "overview.platformNoticeTitle" to "Ruolo di piattaforma rilevato",
        "overview.platformNoticeBody" to "Il tuo account possiede il ruolo Amministratore di sistema. La gestione di piattaforma è disponibile solo da Web nel portale dedicato (apps/admin).",
        "overview.emptyTitle" to "Nessun istituto associato",
        "overview.emptyBody" to "Il tuo account è attivo ma non ha ancora permessi in alcun istituto. Sfoglia gli ITS attivi e invia una richiesta per iniziare.",
        "overview.emptyCta" to "Sfoglia gli ITS attivi",

        // Requests
        "requests.formTitle" to "Richiedi associazione a un ITS",
        "requests.formSubtitle" to "Scegli un istituto attivo e il ruolo desiderato. Il ruolo viene assegnato dopo approvazione autorizzata.",
        "requests.targetRole" to "Ruolo richiesto",
        "requests.submit" to "Invia richiesta",
        "requests.submittedSuccess" to "Richiesta inviata ed in attesa di approvazione.",
        "requests.noInstitutions" to "Nessun istituto attivo disponibile al momento.",
        "requests.listTitle" to "Le mie richieste di associazione",
        "requests.emptyTitle" to "Nessuna richiesta inviata",
        "requests.emptyBody" to "Non hai ancora inviato richieste di associazione.",
        "requests.cancel" to "Annulla richiesta",
        "requests.cancelledSuccess" to "Richiesta annullata.",
        "requests.rejectionReason" to "Motivazione",

        // Stable OpenAPI error codes (22 + NETWORK_ERROR)
        "error.VALIDATION_ERROR" to "Controlla i campi inseriti e riprova.",
        "error.INVALID_CREDENTIALS" to "Email o password non valide.",
        "error.ACCOUNT_SUSPENDED" to "Questo account è attualmente sospeso.",
        "error.FIXTURE_AUTH_DISABLED" to "L’autenticazione con gli account fixture di sviluppo è disabilitata in questo ambiente.",
        "error.UNAUTHENTICATED" to "Effettua l’accesso per continuare.",
        "error.SESSION_EXPIRED" to "La tua sessione è scaduta. Effettua nuovamente l’accesso.",
        "error.SESSION_AUDIENCE_MISMATCH" to "Questa sessione non è autorizzata ad accedere a questa risorsa.",
        "error.PLATFORM_ROLE_REQUIRED" to "È richiesto il ruolo di Amministratore di sistema per questa risorsa.",
        "error.INSTITUTION_ACCESS_DENIED" to "Non disponi dei permessi necessari per accedere a questo istituto.",
        "error.INSTITUTION_SCOPE_REQUIRED" to "Questa richiesta deve essere gestita da un amministratore dell’istituto di destinazione.",
        "error.MEMBERSHIP_SUSPENDED" to "La tua membership o l’istituto sono attualmente sospesi.",
        "error.EMAIL_ALREADY_EXISTS" to "Esiste già un account registrato con questa email.",
        "error.INSTITUTION_SLUG_CONFLICT" to "Esiste già un istituto con questo slug.",
        "error.INSTITUTION_SUSPENDED" to "Questo istituto è attualmente sospeso.",
        "error.ROLE_ALREADY_ASSIGNED" to "Questo ruolo è già assegnato nell’istituto selezionato.",
        "error.DUPLICATE_PENDING_REQUEST" to "Esiste già una richiesta in attesa per questo istituto e questo ruolo.",
        "error.REQUEST_NOT_PENDING" to "Questa richiesta non è più in stato di attesa.",
        "error.LAST_SYSTEM_ADMIN_GUARD" to "Impossibile sospendere o rimuovere il ruolo all’ultimo Amministratore di sistema attivo.",
        "error.LAST_INSTITUTION_ADMIN_GUARD" to "Impossibile lasciare un istituto attivo senza almeno un Amministratore di istituto attivo.",
        "error.ACCOUNT_PROVISIONING_DETAILS_REQUIRED" to "Nome completo e password iniziale sono obbligatori per nuovi account.",
        "error.NOT_FOUND" to "La risorsa richiesta non è stata trovata.",
        "error.INTERNAL_SERVER_ERROR" to "Si è verificato un errore imprevisto del server. Riprova.",
        "error.NETWORK_ERROR" to "Impossibile contattare il servizio di identità. Verifica che il server sia avviato e riprova.",
    )

    fun dictionaryFor(locale: MobileLocale): Map<String, String> =
        when (locale) {
            MobileLocale.IT -> it
            MobileLocale.EN -> en
        }

    fun get(locale: MobileLocale, key: String): String =
        dictionaryFor(locale)[key] ?: key

    fun errorMessage(locale: MobileLocale, errorCode: String?): String {
        val dict = dictionaryFor(locale)
        if (!errorCode.isNullOrBlank()) {
            dict["error.$errorCode"]?.let { return it }
        }
        return dict.getValue("error.INTERNAL_SERVER_ERROR")
    }

    fun roleLabel(locale: MobileLocale, roleKey: String): String =
        dictionaryFor(locale)["role.$roleKey"] ?: roleKey

    fun statusLabel(locale: MobileLocale, status: String): String =
        dictionaryFor(locale)["status.$status"] ?: status
}
