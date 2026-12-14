import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { ApiErrorCode, ApiHttpException } from '../common/api-error';
import { isPgUniqueViolation } from '../common/pg-errors';
import { IDENTITY_DB, type IdentityDatabase } from '../db/database.module';
import {
  type AuditScope,
  institutionRoleAssignments,
  type InstitutionRoleKey,
  institutions,
  membershipRequests,
  type MembershipRequestStatus,
  memberships,
} from '../db/schema';

const UuidSchema = z.string().uuid();

export interface PublicInstitutionItem {
  id: string;
  slug: string;
  name: string;
  status: 'ACTIVE';
}

export interface UserMembershipRequestView {
  id: string;
  institution: {
    id: string;
    slug: string;
    name: string;
    status: 'ACTIVE' | 'SUSPENDED';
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
export class MembershipRequestsService {
  constructor(
    @Inject(IDENTITY_DB) private readonly db: IdentityDatabase,
    private readonly auditService: AuditService,
  ) {}

  async listPublicActiveInstitutions(): Promise<PublicInstitutionItem[]> {
    const rows = await this.db
      .select({
        id: institutions.id,
        slug: institutions.slug,
        name: institutions.name,
        status: institutions.status,
      })
      .from(institutions)
      .where(eq(institutions.status, 'ACTIVE'))
      .orderBy(asc(institutions.name));

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      status: 'ACTIVE' as const,
    }));
  }

  async listMyRequests(accountId: string): Promise<UserMembershipRequestView[]> {
    const rows = await this.db
      .select({
        id: membershipRequests.id,
        requestedRoleKey: membershipRequests.requestedRoleKey,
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
      })
      .from(membershipRequests)
      .innerJoin(
        institutions,
        eq(membershipRequests.institutionId, institutions.id),
      )
      .where(eq(membershipRequests.accountId, accountId))
      .orderBy(desc(membershipRequests.createdAt));

    return rows.map((row) => ({
      id: row.id,
      institution: {
        id: row.institutionId,
        slug: row.institutionSlug,
        name: row.institutionName,
        status: row.institutionStatus,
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

  async createMyRequest(
    accountId: string,
    params: {
      institutionId: string;
      requestedRoleKey: InstitutionRoleKey;
      localAlias?: string | null;
      note?: string | null;
    },
  ): Promise<UserMembershipRequestView> {
    if (!UuidSchema.safeParse(params.institutionId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Institution identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const [institution] = await this.db
      .select()
      .from(institutions)
      .where(eq(institutions.id, params.institutionId))
      .limit(1);

    if (!institution) {
      throw new ApiHttpException(
        ApiErrorCode.NOT_FOUND,
        'Institution not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    if (institution.status !== 'ACTIVE') {
      throw new ApiHttpException(
        ApiErrorCode.INSTITUTION_SUSPENDED,
        'Cannot submit membership requests to a suspended institution.',
        HttpStatus.CONFLICT,
      );
    }

    // Prevent requesting a role the user already holds in an active membership.
    const [existingMembership] = await this.db
      .select()
      .from(memberships)
      .where(
        and(
          eq(memberships.accountId, accountId),
          eq(memberships.institutionId, institution.id),
        ),
      )
      .limit(1);

    if (existingMembership && existingMembership.status === 'ACTIVE') {
      const [existingRole] = await this.db
        .select()
        .from(institutionRoleAssignments)
        .where(
          and(
            eq(institutionRoleAssignments.membershipId, existingMembership.id),
            eq(institutionRoleAssignments.roleKey, params.requestedRoleKey),
          ),
        )
        .limit(1);

      if (existingRole) {
        throw new ApiHttpException(
          ApiErrorCode.ROLE_ALREADY_ASSIGNED,
          'You already hold this role in the selected institution.',
          HttpStatus.CONFLICT,
        );
      }
    }

    const normalizedAlias =
      params.localAlias && params.localAlias.trim().length > 0
        ? params.localAlias.trim()
        : null;
    const normalizedNote =
      params.note && params.note.trim().length > 0 ? params.note.trim() : null;

    let created;
    try {
      const [inserted] = await this.db
        .insert(membershipRequests)
        .values({
          accountId,
          institutionId: institution.id,
          requestedRoleKey: params.requestedRoleKey,
          localAlias: normalizedAlias,
          note: normalizedNote,
          status: 'PENDING',
        })
        .returning();
      created = inserted;
    } catch (error) {
      if (isPgUniqueViolation(error, 'membership_requests_unique_pending_uidx')) {
        throw new ApiHttpException(
          ApiErrorCode.DUPLICATE_PENDING_REQUEST,
          'A pending request for this institution and role already exists.',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }

    if (!created) {
      throw new ApiHttpException(
        ApiErrorCode.INTERNAL_SERVER_ERROR,
        'Unable to create membership request.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      id: created.id,
      institution: {
        id: institution.id,
        slug: institution.slug,
        name: institution.name,
        status: institution.status,
      },
      requestedRoleKey: created.requestedRoleKey,
      localAlias: created.localAlias,
      note: created.note,
      status: created.status,
      reviewedAt: created.reviewedAt ? created.reviewedAt.toISOString() : null,
      rejectionReason: created.rejectionReason,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  }

  async cancelMyRequest(accountId: string, requestId: string): Promise<void> {
    if (!UuidSchema.safeParse(requestId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Request identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const [existing] = await this.db
      .select()
      .from(membershipRequests)
      .where(
        and(
          eq(membershipRequests.id, requestId),
          eq(membershipRequests.accountId, accountId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new ApiHttpException(
        ApiErrorCode.NOT_FOUND,
        'Membership request not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    if (existing.status !== 'PENDING') {
      throw new ApiHttpException(
        ApiErrorCode.REQUEST_NOT_PENDING,
        'Only pending membership requests can be cancelled.',
        HttpStatus.CONFLICT,
      );
    }

    await this.db
      .update(membershipRequests)
      .set({
        status: 'CANCELLED',
        updatedAt: new Date(),
      })
      .where(eq(membershipRequests.id, requestId));
  }

  async approvePendingRequest(params: {
    requestId: string;
    reviewerAccountId: string;
    auditScope: AuditScope;
    expectedInstitutionId?: string;
    requireInstitutionAdminRoleOnly?: boolean;
  }): Promise<{
    requestId: string;
    membershipId: string;
    institutionId: string;
    accountId: string;
    assignedRoleKey: InstitutionRoleKey;
    status: 'APPROVED';
    reviewedAt: string;
  }> {
    if (!UuidSchema.safeParse(params.requestId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Request identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.db.transaction(async (tx) => {
      const [reqRow] = await tx
        .select()
        .from(membershipRequests)
        .where(eq(membershipRequests.id, params.requestId))
        .limit(1);

      if (
        !reqRow ||
        (params.expectedInstitutionId &&
          reqRow.institutionId !== params.expectedInstitutionId)
      ) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Membership request not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      if (
        params.requireInstitutionAdminRoleOnly &&
        reqRow.requestedRoleKey !== 'institution_admin'
      ) {
        throw new ApiHttpException(
          ApiErrorCode.INSTITUTION_SCOPE_REQUIRED,
          'Platform administrators may only review institution_admin membership requests.',
          HttpStatus.FORBIDDEN,
        );
      }

      if (reqRow.status !== 'PENDING') {
        throw new ApiHttpException(
          ApiErrorCode.REQUEST_NOT_PENDING,
          'Only pending membership requests can be approved.',
          HttpStatus.CONFLICT,
        );
      }

      const [institution] = await tx
        .select()
        .from(institutions)
        .where(eq(institutions.id, reqRow.institutionId))
        .limit(1);

      if (!institution || institution.status !== 'ACTIVE') {
        throw new ApiHttpException(
          ApiErrorCode.INSTITUTION_SUSPENDED,
          'Cannot approve membership requests for a suspended institution.',
          HttpStatus.CONFLICT,
        );
      }

      const now = new Date();
      await tx
        .update(membershipRequests)
        .set({
          status: 'APPROVED',
          reviewedByAccountId: params.reviewerAccountId,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(membershipRequests.id, reqRow.id));

      const [existingMembership] = await tx
        .select()
        .from(memberships)
        .where(
          and(
            eq(memberships.accountId, reqRow.accountId),
            eq(memberships.institutionId, reqRow.institutionId),
          ),
        )
        .limit(1);

      let membershipId: string;
      if (existingMembership) {
        membershipId = existingMembership.id;
        await tx
          .update(memberships)
          .set({
            status: 'ACTIVE',
            localAlias: existingMembership.localAlias ?? reqRow.localAlias,
            updatedAt: now,
          })
          .where(eq(memberships.id, existingMembership.id));
      } else {
        const [insertedMembership] = await tx
          .insert(memberships)
          .values({
            accountId: reqRow.accountId,
            institutionId: reqRow.institutionId,
            localAlias: reqRow.localAlias,
            status: 'ACTIVE',
            isDevFixture: false,
          })
          .returning({ id: memberships.id });
        if (!insertedMembership) {
          throw new ApiHttpException(
            ApiErrorCode.INTERNAL_SERVER_ERROR,
            'Unable to create membership.',
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
        }
        membershipId = insertedMembership.id;
      }

      await tx
        .insert(institutionRoleAssignments)
        .values({
          membershipId,
          roleKey: reqRow.requestedRoleKey,
          isDevFixture: false,
        })
        .onConflictDoNothing();

      await this.auditService.record(
        {
          actorAccountId: params.reviewerAccountId,
          scope: params.auditScope,
          institutionId: reqRow.institutionId,
          action: 'membership_request.approved',
          targetType: 'membership_request',
          targetId: reqRow.id,
          metadata: {
            accountId: reqRow.accountId,
            membershipId,
            assignedRoleKey: reqRow.requestedRoleKey,
          },
        },
        tx,
      );

      return {
        requestId: reqRow.id,
        membershipId,
        institutionId: reqRow.institutionId,
        accountId: reqRow.accountId,
        assignedRoleKey: reqRow.requestedRoleKey,
        status: 'APPROVED' as const,
        reviewedAt: now.toISOString(),
      };
    });
  }

  async rejectPendingRequest(params: {
    requestId: string;
    reviewerAccountId: string;
    auditScope: AuditScope;
    rejectionReason?: string | null;
    expectedInstitutionId?: string;
    requireInstitutionAdminRoleOnly?: boolean;
  }): Promise<{
    requestId: string;
    institutionId: string;
    accountId: string;
    requestedRoleKey: InstitutionRoleKey;
    status: 'REJECTED';
    rejectionReason: string | null;
    reviewedAt: string;
  }> {
    if (!UuidSchema.safeParse(params.requestId).success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Request identifier must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const reasonNormalized =
      params.rejectionReason && params.rejectionReason.trim().length > 0
        ? params.rejectionReason.trim()
        : null;

    return this.db.transaction(async (tx) => {
      const [reqRow] = await tx
        .select()
        .from(membershipRequests)
        .where(eq(membershipRequests.id, params.requestId))
        .limit(1);

      if (
        !reqRow ||
        (params.expectedInstitutionId &&
          reqRow.institutionId !== params.expectedInstitutionId)
      ) {
        throw new ApiHttpException(
          ApiErrorCode.NOT_FOUND,
          'Membership request not found.',
          HttpStatus.NOT_FOUND,
        );
      }

      if (
        params.requireInstitutionAdminRoleOnly &&
        reqRow.requestedRoleKey !== 'institution_admin'
      ) {
        throw new ApiHttpException(
          ApiErrorCode.INSTITUTION_SCOPE_REQUIRED,
          'Platform administrators may only review institution_admin membership requests.',
          HttpStatus.FORBIDDEN,
        );
      }

      if (reqRow.status !== 'PENDING') {
        throw new ApiHttpException(
          ApiErrorCode.REQUEST_NOT_PENDING,
          'Only pending membership requests can be rejected.',
          HttpStatus.CONFLICT,
        );
      }

      const now = new Date();
      await tx
        .update(membershipRequests)
        .set({
          status: 'REJECTED',
          reviewedByAccountId: params.reviewerAccountId,
          reviewedAt: now,
          rejectionReason: reasonNormalized,
          updatedAt: now,
        })
        .where(eq(membershipRequests.id, reqRow.id));

      await this.auditService.record(
        {
          actorAccountId: params.reviewerAccountId,
          scope: params.auditScope,
          institutionId: reqRow.institutionId,
          action: 'membership_request.rejected',
          targetType: 'membership_request',
          targetId: reqRow.id,
          metadata: {
            accountId: reqRow.accountId,
            requestedRoleKey: reqRow.requestedRoleKey,
            rejectionReason: reasonNormalized,
          },
        },
        tx,
      );

      return {
        requestId: reqRow.id,
        institutionId: reqRow.institutionId,
        accountId: reqRow.accountId,
        requestedRoleKey: reqRow.requestedRoleKey,
        status: 'REJECTED' as const,
        rejectionReason: reasonNormalized,
        reviewedAt: now.toISOString(),
      };
    });
  }
}
