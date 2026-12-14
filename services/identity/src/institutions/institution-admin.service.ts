import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, ne } from 'drizzle-orm';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { hashPassword } from '../auth/password';
import { ApiErrorCode, ApiHttpException } from '../common/api-error';
import { IDENTITY_DB, type IdentityDatabase } from '../db/database.module';
import {
  accounts,
  institutionRoleAssignments,
  type InstitutionRoleKey,
  institutions,
  membershipRequests,
  type MembershipRequestStatus,
  memberships,
  type MembershipStatus,
} from '../db/schema';
import { MembershipRequestsService } from '../onboarding/membership-requests.service';

const UuidSchema = z.string().uuid();

export interface InstitutionMemberView {
  membershipId: string;
  institutionId: string;
  account: {
    id: string;
    email: string;
    displayName: string;
    status: 'ACTIVE' | 'SUSPENDED';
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

@Injectable()
export class InstitutionAdminService {
  constructor(
    @Inject(IDENTITY_DB) private readonly db: IdentityDatabase,
    private readonly auditService: AuditService,
    private readonly membershipRequestsService: MembershipRequestsService,
  ) {}

  async assertInstitutionAdmin(
    actorAccountId: string,
    institutionId: string,
  ): Promise<void> {
    if (!UuidSchema.safeParse(institutionId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Institution identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const rows = await this.db
      .select({ membershipId: memberships.id })
      .from(memberships)
      .innerJoin(institutions, eq(memberships.institutionId, institutions.id))
      .innerJoin(
        institutionRoleAssignments,
        eq(institutionRoleAssignments.membershipId, memberships.id),
      )
      .where(
        and(
          eq(memberships.accountId, actorAccountId),
          eq(memberships.institutionId, institutionId),
          eq(memberships.status, 'ACTIVE'),
          eq(institutions.status, 'ACTIVE'),
          eq(institutionRoleAssignments.roleKey, 'institution_admin'),
        ),
      )
      .limit(1);

    if (rows.length === 0) {
      throw new ApiHttpException(
        ApiErrorCode.INSTITUTION_ACCESS_DENIED,
        'Institution administrator privileges are required for this institution.',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  async listMembers(
    actorAccountId: string,
    institutionId: string,
  ): Promise<InstitutionMemberView[]> {
    await this.assertInstitutionAdmin(actorAccountId, institutionId);

    const rows = await this.db
      .select({
        membershipId: memberships.id,
        institutionId: memberships.institutionId,
        localAlias: memberships.localAlias,
        status: memberships.status,
        createdAt: memberships.createdAt,
        updatedAt: memberships.updatedAt,
        accountId: accounts.id,
        email: accounts.email,
        displayName: accounts.displayName,
        accountStatus: accounts.status,
      })
      .from(memberships)
      .innerJoin(accounts, eq(memberships.accountId, accounts.id))
      .where(eq(memberships.institutionId, institutionId))
      .orderBy(asc(accounts.displayName), asc(accounts.email));

    const membershipIds = rows.map((row) => row.membershipId);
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

    return rows.map((row) => ({
      membershipId: row.membershipId,
      institutionId: row.institutionId,
      account: {
        id: row.accountId,
        email: row.email,
        displayName: row.displayName,
        status: row.accountStatus,
      },
      localAlias: row.localAlias,
      status: row.status,
      roles: rolesByMembership.get(row.membershipId) ?? [],
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async addMemberByEmail(
    actorAccountId: string,
    institutionId: string,
    params: {
      email: string;
      roles: InstitutionRoleKey[];
      localAlias?: string | null;
      displayName?: string;
      initialPassword?: string;
    },
  ): Promise<InstitutionMemberView> {
    await this.assertInstitutionAdmin(actorAccountId, institutionId);

    const emailTrimmed = params.email.trim();
    const emailNormalized = emailTrimmed.toLowerCase();
    const uniqueRoles = Array.from(new Set(params.roles)).sort() as InstitutionRoleKey[];
    const aliasNormalized =
      params.localAlias !== undefined
        ? params.localAlias && params.localAlias.trim().length > 0
          ? params.localAlias.trim()
          : null
        : undefined;

    return this.db.transaction(async (tx) => {
      const [existingAccount] = await tx
        .select()
        .from(accounts)
        .where(eq(accounts.emailNormalized, emailNormalized))
        .limit(1);

      let targetAccount = existingAccount;
      let provisionedNewAccount = false;

      if (targetAccount) {
        if (targetAccount.status !== 'ACTIVE') {
          throw new ApiHttpException(
            ApiErrorCode.ACCOUNT_SUSPENDED,
            'Cannot associate a suspended account.',
            HttpStatus.FORBIDDEN,
          );
        }
        // Security invariant: never overwrite passwordHash or displayName of an existing account.
      } else {
        if (
          !params.displayName ||
          params.displayName.trim().length === 0 ||
          !params.initialPassword ||
          params.initialPassword.length < 8
        ) {
          throw new ApiHttpException(
            ApiErrorCode.ACCOUNT_PROVISIONING_DETAILS_REQUIRED,
            'displayName and initialPassword (minimum 8 characters) are required to provision a new account.',
            HttpStatus.BAD_REQUEST,
          );
        }

        const passwordHash = await hashPassword(params.initialPassword);
        const [createdAccount] = await tx
          .insert(accounts)
          .values({
            email: emailTrimmed,
            emailNormalized,
            displayName: params.displayName.trim(),
            passwordHash,
            status: 'ACTIVE',
            isDevFixture: false,
          })
          .returning();

        if (!createdAccount) {
          throw new ApiHttpException(
            ApiErrorCode.INTERNAL_SERVER_ERROR,
            'Unable to provision account.',
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
        }
        targetAccount = createdAccount;
        provisionedNewAccount = true;
      }

      const now = new Date();
      const [existingMembership] = await tx
        .select()
        .from(memberships)
        .where(
          and(
            eq(memberships.accountId, targetAccount.id),
            eq(memberships.institutionId, institutionId),
          ),
        )
        .limit(1);

      let membershipRow = existingMembership;
      if (membershipRow) {
        const [updated] = await tx
          .update(memberships)
          .set({
            status: 'ACTIVE',
            ...(aliasNormalized !== undefined
              ? { localAlias: aliasNormalized }
              : {}),
            updatedAt: now,
          })
          .where(eq(memberships.id, membershipRow.id))
          .returning();
        membershipRow = updated!;
      } else {
        const [inserted] = await tx
          .insert(memberships)
          .values({
            accountId: targetAccount.id,
            institutionId,
            localAlias: aliasNormalized ?? null,
            status: 'ACTIVE',
            isDevFixture: false,
          })
          .returning();
        membershipRow = inserted!;
      }

      for (const roleKey of uniqueRoles) {
        await tx
          .insert(institutionRoleAssignments)
          .values({
            membershipId: membershipRow.id,
            roleKey,
            isDevFixture: false,
          })
          .onConflictDoNothing();
      }

      const assignedRoleRows = await tx
        .select({ roleKey: institutionRoleAssignments.roleKey })
        .from(institutionRoleAssignments)
        .where(eq(institutionRoleAssignments.membershipId, membershipRow.id))
        .orderBy(asc(institutionRoleAssignments.roleKey));

      await this.auditService.record(
        {
          actorAccountId,
          scope: 'institution',
          institutionId,
          action: 'institution.member.added',
          targetType: 'membership',
          targetId: membershipRow.id,
          metadata: {
            accountId: targetAccount.id,
            provisionedNewAccount,
            addedRoles: uniqueRoles,
          },
        },
        tx,
      );

      return {
        membershipId: membershipRow.id,
        institutionId: membershipRow.institutionId,
        account: {
          id: targetAccount.id,
          email: targetAccount.email,
          displayName: targetAccount.displayName,
          status: targetAccount.status,
        },
        localAlias: membershipRow.localAlias,
        status: membershipRow.status,
        roles: assignedRoleRows.map((r) => r.roleKey),
        createdAt: membershipRow.createdAt.toISOString(),
        updatedAt: membershipRow.updatedAt.toISOString(),
      };
    });
  }

  async updateMember(
    actorAccountId: string,
    institutionId: string,
    membershipId: string,
    params: {
      localAlias?: string | null;
      status?: MembershipStatus;
      roles?: InstitutionRoleKey[];
    },
  ): Promise<InstitutionMemberView> {
    await this.assertInstitutionAdmin(actorAccountId, institutionId);

    if (!UuidSchema.safeParse(membershipId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Membership identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          membershipId: memberships.id,
          institutionId: memberships.institutionId,
          localAlias: memberships.localAlias,
          status: memberships.status,
          createdAt: memberships.createdAt,
          updatedAt: memberships.updatedAt,
          accountId: accounts.id,
          email: accounts.email,
          displayName: accounts.displayName,
          accountStatus: accounts.status,
        })
        .from(memberships)
        .innerJoin(accounts, eq(memberships.accountId, accounts.id))
        .where(
          and(
            eq(memberships.id, membershipId),
            eq(memberships.institutionId, institutionId),
          ),
        )
        .limit(1);

      if (!existing) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Membership not found in this institution.',
          HttpStatus.NOT_FOUND,
        );
      }

      const currentRoleRows = await tx
        .select({ roleKey: institutionRoleAssignments.roleKey })
        .from(institutionRoleAssignments)
        .where(eq(institutionRoleAssignments.membershipId, membershipId));
      const currentRoles = currentRoleRows.map((r) => r.roleKey);

      const nextStatus = params.status ?? existing.status;
      const nextRoles = params.roles
        ? (Array.from(new Set(params.roles)).sort() as InstitutionRoleKey[])
        : currentRoles;

      const currentlyActiveAdmin =
        existing.status === 'ACTIVE' &&
        existing.accountStatus === 'ACTIVE' &&
        currentRoles.includes('institution_admin');
      const remainsActiveAdmin =
        nextStatus === 'ACTIVE' &&
        existing.accountStatus === 'ACTIVE' &&
        nextRoles.includes('institution_admin');

      if (currentlyActiveAdmin && !remainsActiveAdmin) {
        const otherActiveAdmins = await tx
          .select({ membershipId: memberships.id })
          .from(memberships)
          .innerJoin(accounts, eq(memberships.accountId, accounts.id))
          .innerJoin(
            institutionRoleAssignments,
            eq(institutionRoleAssignments.membershipId, memberships.id),
          )
          .where(
            and(
              eq(memberships.institutionId, institutionId),
              eq(memberships.status, 'ACTIVE'),
              eq(accounts.status, 'ACTIVE'),
              eq(institutionRoleAssignments.roleKey, 'institution_admin'),
              ne(memberships.id, membershipId),
            ),
          )
          .limit(1);

        if (otherActiveAdmins.length === 0) {
          throw new ApiHttpException(
            ApiErrorCode.LAST_INSTITUTION_ADMIN_GUARD,
            'Cannot leave an active institution without any active institution administrator.',
            HttpStatus.CONFLICT,
          );
        }
      }

      const nextAlias =
        params.localAlias !== undefined
          ? params.localAlias && params.localAlias.trim().length > 0
            ? params.localAlias.trim()
            : null
          : existing.localAlias;

      const now = new Date();
      const [updatedMembership] = await tx
        .update(memberships)
        .set({
          localAlias: nextAlias,
          status: nextStatus,
          updatedAt: now,
        })
        .where(eq(memberships.id, membershipId))
        .returning();

      if (params.roles) {
        await tx
          .delete(institutionRoleAssignments)
          .where(eq(institutionRoleAssignments.membershipId, membershipId));

        for (const roleKey of nextRoles) {
          await tx.insert(institutionRoleAssignments).values({
            membershipId,
            roleKey,
            isDevFixture: false,
          });
        }
      }

      await this.auditService.record(
        {
          actorAccountId,
          scope: 'institution',
          institutionId,
          action: 'institution.member.updated',
          targetType: 'membership',
          targetId: membershipId,
          metadata: {
            accountId: existing.accountId,
            status: nextStatus,
            roles: nextRoles,
            localAlias: nextAlias,
          },
        },
        tx,
      );

      return {
        membershipId: updatedMembership!.id,
        institutionId: updatedMembership!.institutionId,
        account: {
          id: existing.accountId,
          email: existing.email,
          displayName: existing.displayName,
          status: existing.accountStatus,
        },
        localAlias: updatedMembership!.localAlias,
        status: updatedMembership!.status,
        roles: nextRoles,
        createdAt: updatedMembership!.createdAt.toISOString(),
        updatedAt: updatedMembership!.updatedAt.toISOString(),
      };
    });
  }

  async listMembershipRequests(
    actorAccountId: string,
    institutionId: string,
    statusFilter?: MembershipRequestStatus,
  ): Promise<InstitutionMembershipRequestView[]> {
    await this.assertInstitutionAdmin(actorAccountId, institutionId);

    const conditions = [eq(membershipRequests.institutionId, institutionId)];
    if (statusFilter) {
      conditions.push(eq(membershipRequests.status, statusFilter));
    }

    const rows = await this.db
      .select({
        id: membershipRequests.id,
        institutionId: membershipRequests.institutionId,
        requestedRoleKey: membershipRequests.requestedRoleKey,
        localAlias: membershipRequests.localAlias,
        note: membershipRequests.note,
        status: membershipRequests.status,
        reviewedAt: membershipRequests.reviewedAt,
        rejectionReason: membershipRequests.rejectionReason,
        createdAt: membershipRequests.createdAt,
        updatedAt: membershipRequests.updatedAt,
        accountId: accounts.id,
        email: accounts.email,
        displayName: accounts.displayName,
      })
      .from(membershipRequests)
      .innerJoin(accounts, eq(membershipRequests.accountId, accounts.id))
      .where(and(...conditions))
      .orderBy(desc(membershipRequests.createdAt));

    return rows.map((row) => ({
      id: row.id,
      institutionId: row.institutionId,
      account: {
        id: row.accountId,
        email: row.email,
        displayName: row.displayName,
      },
      requestedRoleKey: row.requestedRoleKey,
      localAlias: row.localAlias,
      note: row.note,
      status: row.status,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
      rejectionReason: row.rejectionReason,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async approveRequest(
    actorAccountId: string,
    institutionId: string,
    requestId: string,
  ) {
    await this.assertInstitutionAdmin(actorAccountId, institutionId);
    return this.membershipRequestsService.approvePendingRequest({
      requestId,
      reviewerAccountId: actorAccountId,
      auditScope: 'institution',
      expectedInstitutionId: institutionId,
    });
  }

  async rejectRequest(
    actorAccountId: string,
    institutionId: string,
    requestId: string,
    rejectionReason?: string | null,
  ) {
    await this.assertInstitutionAdmin(actorAccountId, institutionId);
    return this.membershipRequestsService.rejectPendingRequest({
      requestId,
      reviewerAccountId: actorAccountId,
      auditScope: 'institution',
      expectedInstitutionId: institutionId,
      rejectionReason,
    });
  }
}
