export const en = {
  // Brand & common
  'app.brand': 'School Manager',
  'app.web.portalBadge': 'User & Institution Portal',
  'app.admin.portalBadge': 'Platform Administration',
  'common.loading': 'Loading…',
  'common.save': 'Save changes',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.create': 'Create',
  'common.edit': 'Edit',
  'common.refresh': 'Refresh',
  'common.signOut': 'Sign out',
  'common.email': 'Email',
  'common.password': 'Password',
  'common.displayName': 'Full name',
  'common.status': 'Status',
  'common.roles': 'Roles',
  'common.actions': 'Actions',
  'common.institution': 'Institution',
  'common.localAlias': 'Local display alias',
  'common.localAliasOptional': 'Local display alias (optional)',
  'common.note': 'Note',
  'common.noteOptional': 'Note (optional)',
  'common.none': 'None',
  'common.all': 'All',
  'common.createdAt': 'Created',
  'common.reviewedAt': 'Reviewed',
  'common.language': 'Language',
  'common.language.it': 'Italiano',
  'common.language.en': 'English',

  // Status labels
  'status.ACTIVE': 'Active',
  'status.SUSPENDED': 'Suspended',
  'status.PENDING': 'Pending',
  'status.APPROVED': 'Approved',
  'status.REJECTED': 'Rejected',
  'status.CANCELLED': 'Cancelled',

  // Role labels
  'role.system_admin': 'System Administrator',
  'role.institution_admin': 'Institution Administrator',
  'role.teacher': 'Teacher',
  'role.student': 'Student',

  // Auth screens
  'auth.signInTitle': 'Sign in to School Manager',
  'auth.signInSubtitle': 'Access your institutions, roles, and membership requests.',
  'auth.signInSubmit': 'Sign in',
  'auth.registerTitle': 'Create an account',
  'auth.registerSubtitle':
    'Register with zero initial permissions, then request membership in one or more ITS institutions.',
  'auth.registerSubmit': 'Create account',
  'auth.tabSignIn': 'Sign in',
  'auth.tabRegister': 'Register',
  'auth.passwordHint': 'Minimum 8 characters',
  'auth.adminSignInTitle': 'Platform Administration Sign In',
  'auth.adminSignInSubtitle':
    'Dedicated portal for System Administrators. Institution accounts cannot access this portal.',
  'auth.adminSignInSubmit': 'Sign in as System Administrator',
  'auth.devHintTitle': 'Local development fixture accounts',
  'auth.devHintBody':
    'In local development mode with fixtures enabled, sample accounts use @dev.schoolmanager.local (see services/identity/README.md).',

  // Web portal navigation & overview
  'web.nav.overview': 'My Institutions',
  'web.nav.requests': 'ITS Directory & Requests',
  'web.nav.institutionAdmin': 'Institution Admin',
  'web.overview.title': 'Your Institutions & Roles',
  'web.overview.selectInstitution': 'Selected institution',
  'web.overview.aliasLabel': 'Local alias in this institution',
  'web.overview.rolesLabel': 'Assigned roles',
  'web.overview.permissionsLabel': 'Effective permissions',
  'web.overview.platformNoticeTitle': 'Platform administrator role detected',
  'web.overview.platformNoticeBody':
    'Your account holds a System Administrator role. Use the dedicated Platform Administration portal (apps/admin) to manage institutions, global accounts, and platform governance.',
  'web.overview.emptyTitle': 'No institution memberships yet',
  'web.overview.emptyBody':
    'Your account is active with zero institution permissions. Browse active ITS institutions and request a role to get started.',
  'web.overview.emptyCta': 'Browse active ITS institutions',

  // Web portal: public ITS directory & membership requests
  'web.requests.directoryTitle': 'Request membership in an ITS institution',
  'web.requests.directorySubtitle':
    'Choose an active institution and the role you are requesting. Roles take effect only after authorized approval.',
  'web.requests.targetRole': 'Requested role',
  'web.requests.submit': 'Submit request',
  'web.requests.submittedSuccess': 'Membership request submitted and awaiting review.',
  'web.requests.noActiveInstitutions': 'No active institutions are currently available.',
  'web.requests.myRequestsTitle': 'My membership requests',
  'web.requests.emptyTitle': 'No membership requests',
  'web.requests.emptyBody': 'You have not submitted any membership requests yet.',
  'web.requests.cancelButton': 'Cancel request',
  'web.requests.cancelledSuccess': 'Membership request cancelled.',
  'web.requests.rejectionReason': 'Reason',

  // Web portal: Institution Admin
  'web.instAdmin.title': 'Institution Administration',
  'web.instAdmin.subtitle':
    'Manage members, roles, and pending requests strictly inside the selected institution.',
  'web.instAdmin.membersTab': 'Members',
  'web.instAdmin.requestsTab': 'Pending Requests',
  'web.instAdmin.addMemberTitle': 'Add or associate member by email',
  'web.instAdmin.addMemberHelp':
    'Enter an exact email address. If the user already has a School Manager account, their membership is linked immediately without changing their password or exposing other institutions. For a brand new email, also provide full name and an initial password.',
  'web.instAdmin.initialPassword': 'Initial password (only for new accounts)',
  'web.instAdmin.displayNameOptional': 'Full name (only for new accounts)',
  'web.instAdmin.addMemberSubmit': 'Add member',
  'web.instAdmin.memberAdded': 'Member added to the institution.',
  'web.instAdmin.memberUpdated': 'Member updated.',
  'web.instAdmin.editMemberTitle': 'Edit member',
  'web.instAdmin.noMembers': 'No members found in this institution.',
  'web.instAdmin.noRequests': 'No membership requests found for this filter.',
  'web.instAdmin.approve': 'Approve',
  'web.instAdmin.reject': 'Reject',
  'web.instAdmin.rejectPrompt': 'Rejection reason (optional)',
  'web.instAdmin.requestApproved': 'Request approved and role assigned.',
  'web.instAdmin.requestRejected': 'Request rejected.',

  // Admin portal navigation & sections
  'admin.nav.institutions': 'Institutions',
  'admin.nav.accounts': 'Accounts',
  'admin.nav.requests': 'Admin Requests',
  'admin.nav.audit': 'Audit Log',

  // Admin portal: Institutions
  'admin.institutions.title': 'ITS Institutions',
  'admin.institutions.subtitle':
    'Create and govern autonomous ITS institutions and appoint or revoke their Institution Administrators.',
  'admin.institutions.createTitle': 'Create institution',
  'admin.institutions.name': 'Institution name',
  'admin.institutions.slug': 'URL slug',
  'admin.institutions.slugHelp': 'Lowercase letters, numbers, and hyphens (e.g. its-marche-tech)',
  'admin.institutions.created': 'Institution created.',
  'admin.institutions.updated': 'Institution updated.',
  'admin.institutions.manageAdmins': 'Manage admins',
  'admin.institutions.suspend': 'Suspend',
  'admin.institutions.activate': 'Activate',
  'admin.institutions.adminsModalTitle': 'Institution Administrators',
  'admin.institutions.appointEmail': 'Existing account email to appoint',
  'admin.institutions.appointSubmit': 'Appoint Institution Admin',
  'admin.institutions.appointed': 'Institution Administrator appointed.',
  'admin.institutions.revokeAdmin': 'Revoke admin role',
  'admin.institutions.revoked': 'Institution Administrator role revoked.',
  'admin.institutions.noAdmins': 'No Institution Administrators assigned yet.',
  'admin.institutions.empty': 'No institutions found.',

  // Admin portal: Accounts
  'admin.accounts.title': 'Platform Accounts',
  'admin.accounts.subtitle':
    'Create global accounts, manage account status, and grant or revoke the System Administrator platform role.',
  'admin.accounts.createTitle': 'Create account',
  'admin.accounts.grantSysAdminCheckbox': 'Grant System Administrator platform role',
  'admin.accounts.created': 'Account created.',
  'admin.accounts.updated': 'Account updated.',
  'admin.accounts.grantSysAdmin': 'Grant System Admin',
  'admin.accounts.revokeSysAdmin': 'Revoke System Admin',
  'admin.accounts.suspend': 'Suspend',
  'admin.accounts.activate': 'Activate',
  'admin.accounts.empty': 'No accounts found.',

  // Admin portal: Institution Admin requests
  'admin.requests.title': 'Institution Administrator Requests',
  'admin.requests.subtitle':
    'Review pending requests for the institution_admin role. Teacher and student requests are reviewed by each institution.',
  'admin.requests.empty': 'No institution_admin requests match the selected filter.',
  'admin.requests.approved': 'Institution Administrator request approved.',
  'admin.requests.rejected': 'Institution Administrator request rejected.',

  // Admin portal: Audit Log
  'admin.audit.title': 'Audit Log',
  'admin.audit.subtitle': 'Immutable log of platform and institution governance mutations.',
  'admin.audit.scope': 'Scope',
  'admin.audit.scope.platform': 'Platform',
  'admin.audit.scope.institution': 'Institution',
  'admin.audit.action': 'Action',
  'admin.audit.actor': 'Actor',
  'admin.audit.target': 'Target',
  'admin.audit.details': 'Metadata',
  'admin.audit.empty': 'No audit log entries found.',

  // Stable API error code mappings (mirrors contracts/identity/openapi.yaml)
  'error.VALIDATION_ERROR': 'Please check the entered fields and try again.',
  'error.INVALID_CREDENTIALS': 'Invalid email or password.',
  'error.ACCOUNT_SUSPENDED': 'This account is suspended.',
  'error.FIXTURE_AUTH_DISABLED':
    'Development fixture authentication is disabled in this environment.',
  'error.UNAUTHENTICATED': 'Please sign in to continue.',
  'error.SESSION_EXPIRED': 'Your session has expired. Please sign in again.',
  'error.SESSION_AUDIENCE_MISMATCH':
    'This session belongs to a different portal and cannot access this resource.',
  'error.PLATFORM_ROLE_REQUIRED':
    'A System Administrator role is required to access this portal.',
  'error.INSTITUTION_ACCESS_DENIED':
    'You do not have permission to access this institution.',
  'error.INSTITUTION_SCOPE_REQUIRED':
    'This request must be reviewed by an administrator of the target institution.',
  'error.MEMBERSHIP_SUSPENDED': 'Your membership or institution is currently suspended.',
  'error.EMAIL_ALREADY_EXISTS': 'An account with this email address already exists.',
  'error.INSTITUTION_SLUG_CONFLICT': 'An institution with this slug already exists.',
  'error.INSTITUTION_SUSPENDED': 'This institution is currently suspended.',
  'error.ROLE_ALREADY_ASSIGNED': 'This role is already assigned in the selected institution.',
  'error.DUPLICATE_PENDING_REQUEST':
    'A pending request for this institution and role already exists.',
  'error.REQUEST_NOT_PENDING': 'This request is no longer pending.',
  'error.LAST_SYSTEM_ADMIN_GUARD':
    'Cannot suspend or demote the last active System Administrator.',
  'error.LAST_INSTITUTION_ADMIN_GUARD':
    'Cannot leave an active institution without an active Institution Administrator.',
  'error.ACCOUNT_PROVISIONING_DETAILS_REQUIRED':
    'No existing account matches this email. Provide a full name and an initial password (minimum 8 characters) to create it.',
  'error.NOT_FOUND': 'The requested resource was not found.',
  'error.INTERNAL_SERVER_ERROR': 'An unexpected server error occurred. Please try again.',
  'error.NETWORK_ERROR':
    'Unable to reach the identity service. Verify the server is running and try again.',
} as const;

export type TranslationKey = keyof typeof en;
export type TranslationDictionary = Record<TranslationKey, string>;
