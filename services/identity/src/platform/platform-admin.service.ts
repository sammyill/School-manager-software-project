import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, ne } from 'drizzle-orm';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { hashPassword } from '../auth/password';
import { ApiErrorCode, ApiHttpException } from '../common/api-error';
import { isPgUniqueViolation } from '../common/pg-errors';
import { IDENTITY_DB, type IdentityDatabase } from '../db/database.module';
import {
  accounts,
  type AccountStatus,
  auditLogs,
  type AuditScope,
  institutionRoleAssignments,
  institutions,
  type InstitutionStatus,
  membershipRequests,
  type MembershipRequestStatus,
  memberships,
  type PlatformRoleKey,
  platformRoleAssignments,
} from '../db/schema';
import { MembershipRequestsService } from '../onboarding/membership-requests.service';

const UuidSchema = z.string().uuid();

export interface PlatformInstitutionView {
  id: string;
  slug: string;
  name: string;
  status: InstitutionStatus;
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
  membershipStatus: 'ACTIVE' | 'SUSPENDED';
}

export interface PlatformAdminRequestView {
  id: string;
  institution: {
    id: string;
    slug: string;
    name: string;
    status: InstitutionStatus;
  };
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

@Injectable()
export class PlatformAdminService {
  constructor(
    @Inject(IDENTITY_DB) private readonly db: IdentityDatabase,
    private readonly auditService: AuditService,
    private readonly membershipRequestsService: MembershipRequestsService,
  ) {}

  async listInstitutions(): Promise<PlatformInstitutionView[]> {
    const rows = await this.db
      .select()
      .from(institutions)
      .orderBy(asc(institutions.name));

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async createInstitution(
    actorAccountId: string,
    params: { slug: string; name: string; status?: InstitutionStatus },
  ): Promise<PlatformInstitutionView> {
    const slugNormalized = params.slug.trim().toLowerCase();
    const nameTrimmed = params.name.trim();
    const status = params.status ?? 'ACTIVE';

    return this.db.transaction(async (tx) => {
      let created;
      try {
        const [inserted] = await tx
          .insert(institutions)
          .values({
            slug: slugNormalized,
            name: nameTrimmed,
            status,
            isDevFixture: false,
          })
          .returning();
        created = inserted;
      } catch (error) {
        if (isPgUniqueViolation(error)) {
          throw new ApiHttpException(
            ApiErrorCode.INSTITUTION_SLUG_CONFLICT,
            'An institution with this slug already exists.',
            HttpStatus.CONFLICT,
          );
        }
        throw error;
      }

      if (!created) {
        throw new ApiHttpException(
          ApiErrorCode.INTERNAL_SERVER_ERROR,
          'Unable to create institution.',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      await this.auditService.record(
        {
          actorAccountId,
          scope: 'platform',
          institutionId: created.id,
          action: 'platform.institution.created',
          targetType: 'institution',
          targetId: created.id,
          metadata: {
            slug: created.slug,
            name: created.name,
            status: created.status,
          },
        },
        tx,
      );

      return {
        id: created.id,
        slug: created.slug,
        name: created.name,
        status: created.status,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      };
    });
  }

  async updateInstitution(
    actorAccountId: string,
    institutionId: string,
    params: { slug?: string; name?: string; status?: InstitutionStatus },
  ): Promise<PlatformInstitutionView> {
    if (!UuidSchema.safeParse(institutionId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Institution identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(institutions)
        .where(eq(institutions.id, institutionId))
        .limit(1);

      if (!existing) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Institution not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      const nextSlug =
        params.slug !== undefined ? params.slug.trim().toLowerCase() : existing.slug;
      const nextName =
        params.name !== undefined ? params.name.trim() : existing.name;
      const nextStatus = params.status ?? existing.status;

      let updated;
      try {
        const [row] = await tx
          .update(institutions)
          .set({
            slug: nextSlug,
            name: nextName,
            status: nextStatus,
            updatedAt: new Date(),
          })
          .where(eq(institutions.id, institutionId))
          .returning();
        updated = row!;
      } catch (error) {
        if (isPgUniqueViolation(error)) {
          throw new ApiHttpException(
            ApiErrorCode.INSTITUTION_SLUG_CONFLICT,
            'An institution with this slug already exists.',
            HttpStatus.CONFLICT,
          );
        }
        throw error;
      }

      await this.auditService.record(
        {
          actorAccountId,
          scope: 'platform',
          institutionId: updated.id,
          action: 'platform.institution.updated',
          targetType: 'institution',
          targetId: updated.id,
          metadata: {
            slug: updated.slug,
            name: updated.name,
            status: updated.status,
          },
        },
        tx,
      );

      return {
        id: updated.id,
        slug: updated.slug,
        name: updated.name,
        status: updated.status,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    });
  }

  async listAccounts(): Promise<PlatformAccountView[]> {
    const accountRows = await this.db
      .select()
      .from(accounts)
      .orderBy(asc(accounts.email));

    const accountIds = accountRows.map((a) => a.id);
    const rolesByAccount = new Map<string, PlatformRoleKey[]>();

    if (accountIds.length > 0) {
      const roleRows = await this.db
        .select({
          accountId: platformRoleAssignments.accountId,
          roleKey: platformRoleAssignments.roleKey,
        })
        .from(platformRoleAssignments)
        .where(inArray(platformRoleAssignments.accountId, accountIds))
        .orderBy(asc(platformRoleAssignments.roleKey));

      for (const row of roleRows) {
        const list = rolesByAccount.get(row.accountId) ?? [];
        list.push(row.roleKey);
        rolesByAccount.set(row.accountId, list);
      }
    }

    return accountRows.map((row) => ({
      id: row.id,
      email: row.email,
      displayName: row.displayName,
      status: row.status,
      platformRoles: rolesByAccount.get(row.id) ?? [],
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async createAccount(
    actorAccountId: string,
    params: {
      email: string;
      displayName: string;
      password: string;
      grantSystemAdmin?: boolean;
    },
  ): Promise<PlatformAccountView> {
    const emailTrimmed = params.email.trim();
    const emailNormalized = emailTrimmed.toLowerCase();
    const displayNameTrimmed = params.displayName.trim();
    const passwordHash = await hashPassword(params.password);
    const grantSystemAdmin = params.grantSystemAdmin === true;

    return this.db.transaction(async (tx) => {
      let created;
      try {
        const [inserted] = await tx
          .insert(accounts)
          .values({
            email: emailTrimmed,
            emailNormalized,
            displayName: displayNameTrimmed,
            passwordHash,
            status: 'ACTIVE',
            isDevFixture: false,
          })
          .returning();
        created = inserted;
      } catch (error) {
        if (isPgUniqueViolation(error)) {
          throw new ApiHttpException(
            ApiErrorCode.EMAIL_ALREADY_EXISTS,
            'An account with this email address already exists.',
            HttpStatus.CONFLICT,
          );
        }
        throw error;
      }

      if (!created) {
        throw new ApiHttpException(
          ApiErrorCode.INTERNAL_SERVER_ERROR,
          'Unable to create account.',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      const platformRoles: PlatformRoleKey[] = [];
      if (grantSystemAdmin) {
        await tx.insert(platformRoleAssignments).values({
          accountId: created.id,
          roleKey: 'system_admin',
          isDevFixture: false,
        });
        platformRoles.push('system_admin');
      }

      await this.auditService.record(
        {
          actorAccountId,
          scope: 'platform',
          action: 'platform.account.created',
          targetType: 'account',
          targetId: created.id,
          metadata: {
            email: created.email,
            grantSystemAdmin,
          },
        },
        tx,
      );

      return {
        id: created.id,
        email: created.email,
        displayName: created.displayName,
        status: created.status,
        platformRoles,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      };
    });
  }

  async updateAccount(
    actorAccountId: string,
    accountId: string,
    params: { displayName?: string; status?: AccountStatus },
  ): Promise<PlatformAccountView> {
    if (!UuidSchema.safeParse(accountId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Account identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(accounts)
        .where(eq(accounts.id, accountId))
        .limit(1);

      if (!existing) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Account not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      const currentRoleRows = await tx
        .select({ roleKey: platformRoleAssignments.roleKey })
        .from(platformRoleAssignments)
        .where(eq(platformRoleAssignments.accountId, accountId));
      const platformRoles = currentRoleRows.map((r) => r.roleKey);

      const nextStatus = params.status ?? existing.status;

      // Anti-lockout: prevent suspending the last active system_admin
      if (
        existing.status === 'ACTIVE' &&
        nextStatus === 'SUSPENDED' &&
        platformRoles.includes('system_admin')
      ) {
        const otherActiveSysAdmins = await tx
          .select({ accountId: accounts.id })
          .from(accounts)
          .innerJoin(
            platformRoleAssignments,
            eq(platformRoleAssignments.accountId, accounts.id),
          )
          .where(
            and(
              eq(accounts.status, 'ACTIVE'),
              eq(platformRoleAssignments.roleKey, 'system_admin'),
              ne(accounts.id, accountId),
            ),
          )
          .limit(1);

        if (otherActiveSysAdmins.length === 0) {
          throw new ApiHttpException(
            ApiErrorCode.LAST_SYSTEM_ADMIN_GUARD,
            'Cannot suspend the last active system administrator.',
            HttpStatus.CONFLICT,
          );
        }
      }

      const nextDisplayName =
        params.displayName !== undefined
          ? params.displayName.trim()
          : existing.displayName;

      const [updated] = await tx
        .update(accounts)
        .set({
          displayName: nextDisplayName,
          status: nextStatus,
          updatedAt: new Date(),
        })
        .where(eq(accounts.id, accountId))
        .returning();

      await this.auditService.record(
        {
          actorAccountId,
          scope: 'platform',
          action: 'platform.account.updated',
          targetType: 'account',
          targetId: accountId,
          metadata: {
            displayName: updated!.displayName,
            status: updated!.status,
          },
        },
        tx,
      );

      return {
        id: updated!.id,
        email: updated!.email,
        displayName: updated!.displayName,
        status: updated!.status,
        platformRoles,
        createdAt: updated!.createdAt.toISOString(),
        updatedAt: updated!.updatedAt.toISOString(),
      };
    });
  }

  async grantSystemAdmin(
    actorAccountId: string,
    accountId: string,
  ): Promise<PlatformAccountView> {
    if (!UuidSchema.safeParse(accountId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Account identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(accounts)
        .where(eq(accounts.id, accountId))
        .limit(1);

      if (!existing) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Account not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      if (existing.status !== 'ACTIVE') {
        throw new ApiHttpException(
          ApiErrorCode.ACCOUNT_SUSPENDED,
          'Cannot grant platform roles to a suspended account.',
          HttpStatus.CONFLICT,
        );
      }

      await tx
        .insert(platformRoleAssignments)
        .values({
          accountId,
          roleKey: 'system_admin',
          isDevFixture: false,
        })
        .onConflictDoNothing();

      await this.auditService.record(
        {
          actorAccountId,
          scope: 'platform',
          action: 'platform.role.granted',
          targetType: 'account',
          targetId: accountId,
          metadata: { roleKey: 'system_admin' },
        },
        tx,
      );

      return {
        id: existing.id,
        email: existing.email,
        displayName: existing.displayName,
        status: existing.status,
        platformRoles: ['system_admin'],
        createdAt: existing.createdAt.toISOString(),
        updatedAt: existing.updatedAt.toISOString(),
      };
    });
  }

  async revokeSystemAdmin(
    actorAccountId: string,
    accountId: string,
  ): Promise<PlatformAccountView> {
    if (!UuidSchema.safeParse(accountId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Account identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(accounts)
        .where(eq(accounts.id, accountId))
        .limit(1);

      if (!existing) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Account not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      const [existingAssignment] = await tx
        .select()
        .from(platformRoleAssignments)
        .where(
          and(
            eq(platformRoleAssignments.accountId, accountId),
            eq(platformRoleAssignments.roleKey, 'system_admin'),
          ),
        )
        .limit(1);

      if (existingAssignment) {
        const otherActiveSysAdmins = await tx
          .select({ accountId: accounts.id })
          .from(accounts)
          .innerJoin(
            platformRoleAssignments,
            eq(platformRoleAssignments.accountId, accounts.id),
          )
          .where(
            and(
              eq(accounts.status, 'ACTIVE'),
              eq(platformRoleAssignments.roleKey, 'system_admin'),
              ne(accounts.id, accountId),
            ),
          )
          .limit(1);

        if (otherActiveSysAdmins.length === 0) {
          throw new ApiHttpException(
            ApiErrorCode.LAST_SYSTEM_ADMIN_GUARD,
            'Cannot revoke system_admin from the last active system administrator.',
            HttpStatus.CONFLICT,
          );
        }

        await tx
          .delete(platformRoleAssignments)
          .where(eq(platformRoleAssignments.id, existingAssignment.id));

        await this.auditService.record(
          {
            actorAccountId,
            scope: 'platform',
            action: 'platform.role.revoked',
            targetType: 'account',
            targetId: accountId,
            metadata: { roleKey: 'system_admin' },
          },
          tx,
        );
      }

      return {
        id: existing.id,
        email: existing.email,
        displayName: existing.displayName,
        status: existing.status,
        platformRoles: [],
        createdAt: existing.createdAt.toISOString(),
        updatedAt: existing.updatedAt.toISOString(),
      };
    });
  }

  async listInstitutionAdmins(
    institutionId: string,
  ): Promise<PlatformInstitutionAdminView[]> {
    if (!UuidSchema.safeParse(institutionId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Institution identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const [institution] = await this.db
      .select({ id: institutions.id })
      .from(institutions)
      .where(eq(institutions.id, institutionId))
      .limit(1);

    if (!institution) {
      throw new ApiHttpException(
        ApiErrorCode.NOT_FOUND,
        'Institution not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    const rows = await this.db
      .select({
        membershipId: memberships.id,
        institutionId: memberships.institutionId,
        localAlias: memberships.localAlias,
        membershipStatus: memberships.status,
        accountId: accounts.id,
        email: accounts.email,
        displayName: accounts.displayName,
        accountStatus: accounts.status,
      })
      .from(memberships)
      .innerJoin(accounts, eq(memberships.accountId, accounts.id))
      .innerJoin(
        institutionRoleAssignments,
        eq(institutionRoleAssignments.membershipId, memberships.id),
      )
      .where(
        and(
          eq(memberships.institutionId, institutionId),
          eq(institutionRoleAssignments.roleKey, 'institution_admin'),
        ),
      )
      .orderBy(asc(accounts.email));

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
      membershipStatus: row.membershipStatus,
    }));
  }

  async appointInstitutionAdmin(
    actorAccountId: string,
    institutionId: string,
    params: { accountId?: string; email?: string; localAlias?: string | null },
  ): Promise<PlatformInstitutionAdminView> {
    if (!UuidSchema.safeParse(institutionId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Institution identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.db.transaction(async (tx) => {
      const [institution] = await tx
        .select()
        .from(institutions)
        .where(eq(institutions.id, institutionId))
        .limit(1);

      if (!institution) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Institution not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      let targetAccount;
      if (params.accountId) {
        const [acc] = await tx
          .select()
          .from(accounts)
          .where(eq(accounts.id, params.accountId))
          .limit(1);
        targetAccount = acc;
      } else if (params.email) {
        const [acc] = await tx
          .select()
          .from(accounts)
          .where(eq(accounts.emailNormalized, params.email.trim().toLowerCase()))
          .limit(1);
        targetAccount = acc;
      }

      if (!targetAccount) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Account not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      if (targetAccount.status !== 'ACTIVE') {
        throw new ApiHttpException(
          ApiErrorCode.ACCOUNT_SUSPENDED,
          'Cannot appoint a suspended account as institution administrator.',
          HttpStatus.CONFLICT,
        );
      }

      const aliasNormalized =
        params.localAlias !== undefined
          ? params.localAlias && params.localAlias.trim().length > 0
            ? params.localAlias.trim()
            : null
          : undefined;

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
            updatedAt: new Date(),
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

      await tx
        .insert(institutionRoleAssignments)
        .values({
          membershipId: membershipRow.id,
          roleKey: 'institution_admin',
          isDevFixture: false,
        })
        .onConflictDoNothing();

      await this.auditService.record(
        {
          actorAccountId,
          scope: 'platform',
          institutionId,
          action: 'platform.institution_admin.appointed',
          targetType: 'membership',
          targetId: membershipRow.id,
          metadata: {
            accountId: targetAccount.id,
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
        membershipStatus: membershipRow.status,
      };
    });
  }

  async revokeInstitutionAdmin(
    actorAccountId: string,
    institutionId: string,
    accountId: string,
  ): Promise<void> {
    if (
      !UuidSchema.safeParse(institutionId).success ||
      !UuidSchema.safeParse(accountId).success
    ) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Institution and account identifiers must be valid UUIDs.',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.db.transaction(async (tx) => {
      const [membershipRow] = await tx
        .select()
        .from(memberships)
        .where(
          and(
            eq(memberships.institutionId, institutionId),
            eq(memberships.accountId, accountId),
          ),
        )
        .limit(1);

      if (!membershipRow) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Institution administrator assignment not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      const deleted = await tx
        .delete(institutionRoleAssignments)
        .where(
          and(
            eq(institutionRoleAssignments.membershipId, membershipRow.id),
            eq(institutionRoleAssignments.roleKey, 'institution_admin'),
          ),
        )
        .returning({ id: institutionRoleAssignments.id });

      if (deleted.length === 0) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Institution administrator assignment not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      await this.auditService.record(
        {
          actorAccountId,
          scope: 'platform',
          institutionId,
          action: 'platform.institution_admin.revoked',
          targetType: 'membership',
          targetId: membershipRow.id,
          metadata: {
            accountId,
          },
        },
        tx,
      );
    });
  }

  async listAdminMembershipRequests(filters: {
    status?: MembershipRequestStatus;
    institutionId?: string;
  }): Promise<PlatformAdminRequestView[]> {
    const conditions = [
      eq(membershipRequests.requestedRoleKey, 'institution_admin'),
    ];
    if (filters.status) {
      conditions.push(eq(membershipRequests.status, filters.status));
    }
    if (filters.institutionId) {
      if (!UuidSchema.safeParse(filters.institutionId).success) {
        throw new ApiHttpException(
          ApiErrorCode.VALIDATION_ERROR,
          'Institution identifier must be a valid UUID.',
          HttpStatus.BAD_REQUEST,
        );
      }
      conditions.push(eq(membershipRequests.institutionId, filters.institutionId));
    }

    const rows = await this.db
      .select({
        id: membershipRequests.id,
        localAlias: membershipRequests.localAlias,
        note: membershipRequests.note,
        status: membershipRequests.status,
        reviewedAt: membershipRequests.reviewedAt,
        rejectionReason: membershipRequests.rejectionReason,
        createdAt: membershipRequests.createdAt,
        updatedAt: membershipRequests.updatedAt,
        institutionId: institutions.id,
        institutionSlug: institutions.slug,
        institutionName: institutions.name,
        institutionStatus: institutions.status,
        accountId: accounts.id,
        email: accounts.email,
        displayName: accounts.displayName,
      })
      .from(membershipRequests)
      .innerJoin(
        institutions,
        eq(membershipRequests.institutionId, institutions.id),
      )
      .innerJoin(accounts, eq(membershipRequests.accountId, accounts.id))
      .where(and(...conditions))
      .orderBy(desc(membershipRequests.createdAt));

    return rows.map((row) => ({
      id: row.id,
      institution: {
        id: row.institutionId,
        slug: row.institutionSlug,
        name: row.institutionName,
        status: row.institutionStatus,
      },
      account: {
        id: row.accountId,
        email: row.email,
        displayName: row.displayName,
      },
      requestedRoleKey: 'institution_admin' as const,
      localAlias: row.localAlias,
      note: row.note,
      status: row.status,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
      rejectionReason: row.rejectionReason,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async approveAdminMembershipRequest(
    actorAccountId: string,
    requestId: string,
  ) {
    return this.membershipRequestsService.approvePendingRequest({
      requestId,
      reviewerAccountId: actorAccountId,
      auditScope: 'platform',
      requireInstitutionAdminRoleOnly: true,
    });
  }

  async rejectAdminMembershipRequest(
    actorAccountId: string,
    requestId: string,
    rejectionReason?: string | null,
  ) {
    return this.membershipRequestsService.rejectPendingRequest({
      requestId,
      reviewerAccountId: actorAccountId,
      auditScope: 'platform',
      rejectionReason,
      requireInstitutionAdminRoleOnly: true,
    });
  }

  async listAuditLogs(filters: {
    scope?: AuditScope;
    institutionId?: string;
    limit?: number;
  }): Promise<AuditLogView[]> {
    const conditions = [];
    if (filters.scope) {
      conditions.push(eq(auditLogs.scope, filters.scope));
    }
    if (filters.institutionId) {
      if (!UuidSchema.safeParse(filters.institutionId).success) {
        throw new ApiHttpException(
          ApiErrorCode.VALIDATION_ERROR,
          'Institution identifier must be a valid UUID.',
          HttpStatus.BAD_REQUEST,
        );
      }
      conditions.push(eq(auditLogs.institutionId, filters.institutionId));
    }

    const limit = Math.min(Math.max(filters.limit ?? 50, 1), 200);

    const rows =
      conditions.length > 0
        ? await this.db
            .select()
            .from(auditLogs)
            .where(and(...conditions))
            .orderBy(desc(auditLogs.createdAt))
            .limit(limit)
        : await this.db
            .select()
            .from(auditLogs)
            .orderBy(desc(auditLogs.createdAt))
            .limit(limit);

    return rows.map((row) => ({
      id: row.id,
      actorAccountId: row.actorAccountId,
      scope: row.scope,
      institutionId: row.institutionId,
      action: row.action,
      targetType: row.targetType,
      targetId: row.targetId,
      metadata: row.metadata,
      createdAt: row.createdAt.toISOString(),
    }));
  }
}
