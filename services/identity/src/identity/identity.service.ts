import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import type { AuthenticatedSession } from '../auth/auth.service';
import { ApiErrorCode, ApiHttpException } from '../common/api-error';
import { IDENTITY_DB, type IdentityDatabase } from '../db/database.module';
import {
  institutionRoleAssignments,
  type InstitutionRoleKey,
  institutions,
  memberships,
} from '../db/schema';
import {
  RBAC_CATALOG_VERSION,
  resolveInstitutionPermissions,
  resolvePlatformPermissions,
  type PermissionKey,
} from '../rbac/catalog';

const UuidSchema = z.string().uuid();

export interface MembershipView {
  membershipId: string;
  institution: {
    id: string;
    slug: string;
    name: string;
    status: 'ACTIVE' | 'SUSPENDED';
  };
  localAlias: string | null;
  status: 'ACTIVE' | 'SUSPENDED';
  roles: InstitutionRoleKey[];
  permissions: PermissionKey[];
}

export interface MeProfileView {
  catalogVersion: string;
  session: {
    id: string;
    audience: AuthenticatedSession['audience'];
    expiresAt: string;
  };
  account: {
    id: string;
    email: string;
    displayName: string;
    status: AuthenticatedSession['status'];
  };
  platform: {
    roles: AuthenticatedSession['platformRoles'];
    permissions: PermissionKey[];
  };
  memberships: MembershipView[];
}

@Injectable()
export class IdentityService {
  constructor(@Inject(IDENTITY_DB) private readonly db: IdentityDatabase) {}

  async getMe(session: AuthenticatedSession): Promise<MeProfileView> {
    const membershipRows = await this.db
      .select({
        membershipId: memberships.id,
        localAlias: memberships.localAlias,
        membershipStatus: memberships.status,
        institutionId: institutions.id,
        institutionSlug: institutions.slug,
        institutionName: institutions.name,
        institutionStatus: institutions.status,
      })
      .from(memberships)
      .innerJoin(institutions, eq(memberships.institutionId, institutions.id))
      .where(eq(memberships.accountId, session.accountId))
      .orderBy(asc(institutions.name));

    const membershipIds = membershipRows.map((row) => row.membershipId);
    const rolesByMembership = new Map<string, InstitutionRoleKey[]>();

    if (membershipIds.length > 0) {
      const roleRows = await this.db
        .select({
          membershipId: institutionRoleAssignments.membershipId,
          roleKey: institutionRoleAssignments.roleKey,
        })
        .from(institutionRoleAssignments)
        .where(inArray(institutionRoleAssignments.membershipId, membershipIds))
        .orderBy(asc(institutionRoleAssignments.roleKey));

      for (const roleRow of roleRows) {
        const list = rolesByMembership.get(roleRow.membershipId) ?? [];
        list.push(roleRow.roleKey);
        rolesByMembership.set(roleRow.membershipId, list);
      }
    }

    const formattedMemberships: MembershipView[] = membershipRows.map((row) => {
      const isEffectiveActive =
        row.membershipStatus === 'ACTIVE' && row.institutionStatus === 'ACTIVE';
      const assignedRoles = rolesByMembership.get(row.membershipId) ?? [];
      return {
        membershipId: row.membershipId,
        institution: {
          id: row.institutionId,
          slug: row.institutionSlug,
          name: row.institutionName,
          status: row.institutionStatus,
        },
        localAlias: row.localAlias,
        status: row.membershipStatus,
        roles: assignedRoles,
        permissions: isEffectiveActive
          ? resolveInstitutionPermissions(assignedRoles)
          : [],
      };
    });

    return {
      catalogVersion: RBAC_CATALOG_VERSION,
      session: {
        id: session.sessionId,
        audience: session.audience,
        expiresAt: session.expiresAt.toISOString(),
      },
      account: {
        id: session.accountId,
        email: session.email,
        displayName: session.displayName,
        status: session.status,
      },
      platform: {
        roles: [...session.platformRoles].sort(),
        permissions: resolvePlatformPermissions(session.platformRoles),
      },
      memberships: formattedMemberships,
    };
  }

  async getMyMembership(
    session: AuthenticatedSession,
    institutionId: string,
  ): Promise<MembershipView> {
    if (!UuidSchema.safeParse(institutionId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Institution identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const rows = await this.db
      .select({
        membershipId: memberships.id,
        localAlias: memberships.localAlias,
        membershipStatus: memberships.status,
        institutionId: institutions.id,
        institutionSlug: institutions.slug,
        institutionName: institutions.name,
        institutionStatus: institutions.status,
      })
      .from(memberships)
      .innerJoin(institutions, eq(memberships.institutionId, institutions.id))
      .where(
        and(
          eq(memberships.accountId, session.accountId),
          eq(memberships.institutionId, institutionId),
        ),
      )
      .limit(1);

    const row = rows[0];
    if (!row) {
      throw new ApiHttpException(
        ApiErrorCode.INSTITUTION_ACCESS_DENIED,
        'You do not have access to this institution.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (row.membershipStatus !== 'ACTIVE' || row.institutionStatus !== 'ACTIVE') {
      throw new ApiHttpException(
        ApiErrorCode.MEMBERSHIP_SUSPENDED,
        'Your membership or institution is currently suspended.',
        HttpStatus.FORBIDDEN,
      );
    }

    const roleRows = await this.db
      .select({ roleKey: institutionRoleAssignments.roleKey })
      .from(institutionRoleAssignments)
      .where(eq(institutionRoleAssignments.membershipId, row.membershipId))
      .orderBy(asc(institutionRoleAssignments.roleKey));

    const roles = roleRows.map((r) => r.roleKey);
    const permissions = resolveInstitutionPermissions(roles);

    if (!permissions.includes('organization.membership.read_self')) {
      throw new ApiHttpException(
        ApiErrorCode.INSTITUTION_ACCESS_DENIED,
        'You do not have permission to read membership details for this institution.',
        HttpStatus.FORBIDDEN,
      );
    }

    return {
      membershipId: row.membershipId,
      institution: {
        id: row.institutionId,
        slug: row.institutionSlug,
        name: row.institutionName,
        status: row.institutionStatus,
      },
      localAlias: row.localAlias,
      status: row.membershipStatus,
      roles,
      permissions,
    };
  }
}
