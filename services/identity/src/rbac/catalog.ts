import type { InstitutionRoleKey, PlatformRoleKey } from '../db/schema';

export const RBAC_CATALOG_VERSION = '2026-12-pilot-v1';

export type PermissionKey =
  | 'platform.admin.access'
  | 'platform.institutions.manage'
  | 'platform.accounts.manage'
  | 'platform.institution_admins.manage'
  | 'platform.audit_logs.read'
  | 'organization.membership.read_self'
  | 'organization.members.manage'
  | 'organization.requests.review';

export interface RoleDefinition<TRoleKey extends string = string> {
  key: TRoleKey;
  scope: 'platform' | 'institution';
  permissions: readonly PermissionKey[];
}

export const PLATFORM_ROLE_CATALOG: Readonly<
  Record<PlatformRoleKey, RoleDefinition<PlatformRoleKey>>
> = {
  system_admin: {
    key: 'system_admin',
    scope: 'platform',
    permissions: [
      'platform.admin.access',
      'platform.institutions.manage',
      'platform.accounts.manage',
      'platform.institution_admins.manage',
      'platform.audit_logs.read',
    ],
  },
};

export const INSTITUTION_ROLE_CATALOG: Readonly<
  Record<InstitutionRoleKey, RoleDefinition<InstitutionRoleKey>>
> = {
  institution_admin: {
    key: 'institution_admin',
    scope: 'institution',
    permissions: [
      'organization.membership.read_self',
      'organization.members.manage',
      'organization.requests.review',
    ],
  },
  teacher: {
    key: 'teacher',
    scope: 'institution',
    permissions: ['organization.membership.read_self'],
  },
  student: {
    key: 'student',
    scope: 'institution',
    permissions: ['organization.membership.read_self'],
  },
};

export function resolvePlatformPermissions(
  roles: readonly PlatformRoleKey[],
): PermissionKey[] {
  const permissions = new Set<PermissionKey>();
  for (const role of roles) {
    const def = PLATFORM_ROLE_CATALOG[role];
    for (const permission of def.permissions) {
      permissions.add(permission);
    }
  }
  return Array.from(permissions);
}

export function resolveInstitutionPermissions(
  roles: readonly InstitutionRoleKey[],
): PermissionKey[] {
  const permissions = new Set<PermissionKey>();
  for (const role of roles) {
    const def = INSTITUTION_ROLE_CATALOG[role];
    for (const permission of def.permissions) {
      permissions.add(permission);
    }
  }
  return Array.from(permissions);
}
