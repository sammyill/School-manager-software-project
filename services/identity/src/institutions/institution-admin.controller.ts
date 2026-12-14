import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedSession } from '../auth/auth.service';
import {
  AllowAudiences,
  CurrentSession,
  SessionGuard,
} from '../auth/session.guard';
import { ApiErrorCode, ApiHttpException } from '../common/api-error';
import { InstitutionAdminService } from './institution-admin.service';

const InstitutionRoleSchema = z.enum(['institution_admin', 'teacher', 'student']);

const AddMemberBodySchema = z.object({
  email: z.string().email(),
  roles: z.array(InstitutionRoleSchema).min(1),
  localAlias: z.string().trim().max(120).nullable().optional(),
  displayName: z.string().trim().min(1).max(120).optional(),
  initialPassword: z.string().min(8).max(128).optional(),
});

const UpdateMemberBodySchema = z
  .object({
    localAlias: z.string().trim().max(120).nullable().optional(),
    status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
    roles: z.array(InstitutionRoleSchema).min(1).optional(),
  })
  .refine(
    (data) =>
      data.localAlias !== undefined ||
      data.status !== undefined ||
      data.roles !== undefined,
    { message: 'At least one field must be provided for update.' },
  );

const StatusQuerySchema = z
  .enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'])
  .optional();

const RejectBodySchema = z
  .object({
    rejectionReason: z.string().trim().max(500).nullable().optional(),
  })
  .optional();

@Controller('institutions/:institutionId')
@UseGuards(SessionGuard)
@AllowAudiences('user_portal', 'mobile')
export class InstitutionAdminController {
  constructor(
    private readonly institutionAdminService: InstitutionAdminService,
  ) {}

  @Get('members')
  async listMembers(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
  ) {
    const members = await this.institutionAdminService.listMembers(
      session.accountId,
      institutionId,
    );
    return { members };
  }

  @Post('members')
  @HttpCode(HttpStatus.CREATED)
  async addMember(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
    @Body() rawBody: unknown,
  ) {
    const parsed = AddMemberBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid member payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    return this.institutionAdminService.addMemberByEmail(
      session.accountId,
      institutionId,
      parsed.data,
    );
  }

  @Patch('members/:membershipId')
  async updateMember(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
    @Param('membershipId') membershipId: string,
    @Body() rawBody: unknown,
  ) {
    const parsed = UpdateMemberBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid member update payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    return this.institutionAdminService.updateMember(
      session.accountId,
      institutionId,
      membershipId,
      parsed.data,
    );
  }

  @Get('membership-requests')
  async listRequests(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
    @Query('status') rawStatus?: string,
  ) {
    const parsedStatus = StatusQuerySchema.safeParse(rawStatus || undefined);
    if (!parsedStatus.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid status filter.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const requests = await this.institutionAdminService.listMembershipRequests(
      session.accountId,
      institutionId,
      parsedStatus.data,
    );
    return { requests };
  }

  @Post('membership-requests/:requestId/approve')
  @HttpCode(HttpStatus.OK)
  async approveRequest(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
    @Param('requestId') requestId: string,
  ) {
    return this.institutionAdminService.approveRequest(
      session.accountId,
      institutionId,
      requestId,
    );
  }

  @Post('membership-requests/:requestId/reject')
  @HttpCode(HttpStatus.OK)
  async rejectRequest(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
    @Param('requestId') requestId: string,
    @Body() rawBody: unknown,
  ) {
    const parsed = RejectBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid rejection payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    return this.institutionAdminService.rejectRequest(
      session.accountId,
      institutionId,
      requestId,
      parsed.data?.rejectionReason ?? null,
    );
  }
}
