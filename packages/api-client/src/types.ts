export type SessionAudience = 'user_portal' | 'platform_admin' | 'mobile';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED';
export type InstitutionStatus = 'ACTIVE' | 'SUSPENDED';
export type MembershipStatus = 'ACTIVE' | 'SUSPENDED';
export type PlatformRoleKey = 'system_admin';
export type InstitutionRoleKey = 'institution_admin' | 'teacher' | 'student';
export type MembershipRequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';
export type AuditScope = 'platform' | 'institution';

export interface InstitutionSummary {
  id: string;
  slug: string;
  name: string;
  status: InstitutionStatus;
}

export interface MembershipView {
  membershipId: string;
  institution: InstitutionSummary;
  localAlias: string | null;
  status: MembershipStatus;
  roles: InstitutionRoleKey[];
  permissions: string[];
}

export interface MeProfileResponse {
  catalogVersion: string;
  session: {
    id: string;
    audience: SessionAudience;
    expiresAt: string;
  };
  account: {
    id: string;
    email: string;
    displayName: string;
    status: AccountStatus;
  };
  platform: {
    roles: PlatformRoleKey[];
    permissions: string[];
  };
  memberships: MembershipView[];
  accessToken?: string;
}

export interface PlatformSessionResponse {
  session: {
    id: string;
    audience: 'platform_admin';
    expiresAt: string;
  };
  account: {
    id: string;
    email: string;
    displayName: string;
    status: AccountStatus;
  };
  platform: {
    roles: PlatformRoleKey[];
    permissions: string[];
  };
}

export interface UserMembershipRequestView {
  id: string;
  institution: InstitutionSummary;
  requestedRoleKey: InstitutionRoleKey;
  localAlias: string | null;
  note: string | null;
  status: MembershipRequestStatus;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InstitutionMemberView {
  membershipId: string;
  institutionId: string;
  account: {
    id: string;
    email: string;
    displayName: string;
    status: AccountStatus;
  };
  localAlias: string | null;
  status: MembershipStatus;
  roles: InstitutionRoleKey[];
  createdAt: string;
  updatedAt: string;
}

export interface InstitutionMembershipRequestView {
  id: string;
  institutionId: string;
  account: {
    id: string;
    email: string;
    displayName: string;
  };
  requestedRoleKey: InstitutionRoleKey;
  localAlias: string | null;
  note: string | null;
  status: MembershipRequestStatus;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformInstitutionView extends InstitutionSummary {
  createdAt: string;
  updatedAt: string;
}

export interface PlatformAccountView {
  id: string;
  email: string;
  displayName: string;
  status: AccountStatus;
  platformRoles: PlatformRoleKey[];
  createdAt: string;
  updatedAt: string;
}

export interface PlatformInstitutionAdminView {
  membershipId: string;
  institutionId: string;
  account: {
    id: string;
    email: string;
    displayName: string;
    status: AccountStatus;
  };
  localAlias: string | null;
  membershipStatus: MembershipStatus;
}

export interface PlatformAdminRequestView {
  id: string;
  institution: InstitutionSummary;
  account: {
    id: string;
    email: string;
    displayName: string;
  };
  requestedRoleKey: 'institution_admin';
  localAlias: string | null;
  note: string | null;
  status: MembershipRequestStatus;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogView {
  id: string;
  actorAccountId: string | null;
  scope: AuditScope;
  institutionId: string | null;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}
