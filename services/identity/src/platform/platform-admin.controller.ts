import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedSession } from '../auth/auth.service';
import {
  AllowAudiences,
  CurrentSession,
  RequirePlatformRole,
  SessionGuard,
} from '../auth/session.guard';
import { ApiErrorCode, ApiHttpException } from '../common/api-error';
import { PlatformAdminService } from './platform-admin.service';

const SlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Slug must contain lowercase letters, numbers, and single hyphens.',
  );

const CreateInstitutionBodySchema = z.object({
  slug: SlugSchema,
  name: z.string().trim().min(2).max(160),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
});

const UpdateInstitutionBodySchema = z
  .object({
    slug: SlugSchema.optional(),
    name: z.string().trim().min(2).max(160).optional(),
    status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  })
  .refine(
    (d) => d.slug !== undefined || d.name !== undefined || d.status !== undefined,
    { message: 'At least one field must be provided for update.' },
  );

const CreateAccountBodySchema = z.object({
  email: z.string().email(),
  displayName: z.string().trim().min(1).max(120),
  password: z.string().min(8).max(128),
  grantSystemAdmin: z.boolean().optional().default(false),
});

const UpdateAccountBodySchema = z
  .object({
    displayName: z.string().trim().min(1).max(120).optional(),
    status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  })
  .refine((d) => d.displayName !== undefined || d.status !== undefined, {
    message: 'At least one field must be provided for update.',
  });

const AppointInstitutionAdminBodySchema = z
  .object({
    accountId: z.string().uuid().optional(),
    email: z.string().email().optional(),
    localAlias: z.string().trim().max(120).nullable().optional(),
  })
  .refine((d) => Boolean(d.accountId) !== Boolean(d.email), {
    message: 'Provide either accountId or email.',
  });

const RequestStatusQuerySchema = z
  .enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'])
  .optional();

const RejectBodySchema = z
  .object({
    rejectionReason: z.string().trim().max(500).nullable().optional(),
  })
  .optional();

const AuditScopeQuerySchema = z.enum(['platform', 'institution']).optional();

@Controller('platform')
@UseGuards(SessionGuard)
@AllowAudiences('platform_admin')
@RequirePlatformRole('system_admin')
export class PlatformAdminController {
  constructor(private readonly platformAdminService: PlatformAdminService) {}

  @Get('institutions')
  async listInstitutions() {
    const institutions = await this.platformAdminService.listInstitutions();
    return { institutions };
  }

  @Post('institutions')
  @HttpCode(HttpStatus.CREATED)
  async createInstitution(
    @CurrentSession() session: AuthenticatedSession,
    @Body() rawBody: unknown,
  ) {
    const parsed = CreateInstitutionBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid institution payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    return this.platformAdminService.createInstitution(
      session.accountId,
      parsed.data,
    );
  }

  @Patch('institutions/:institutionId')
  async updateInstitution(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
    @Body() rawBody: unknown,
  ) {
    const parsed = UpdateInstitutionBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid institution update payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    return this.platformAdminService.updateInstitution(
      session.accountId,
      institutionId,
      parsed.data,
    );
  }

  @Get('accounts')
  async listAccounts() {
    const accounts = await this.platformAdminService.listAccounts();
    return { accounts };
  }

  @Post('accounts')
  @HttpCode(HttpStatus.CREATED)
  async createAccount(
    @CurrentSession() session: AuthenticatedSession,
    @Body() rawBody: unknown,
  ) {
    const parsed = CreateAccountBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid account payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    return this.platformAdminService.createAccount(
      session.accountId,
      parsed.data,
    );
  }

  @Patch('accounts/:accountId')
  async updateAccount(
    @CurrentSession() session: AuthenticatedSession,
    @Param('accountId') accountId: string,
    @Body() rawBody: unknown,
  ) {
    const parsed = UpdateAccountBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid account update payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    return this.platformAdminService.updateAccount(
      session.accountId,
      accountId,
      parsed.data,
    );
  }

  @Put('accounts/:accountId/platform-roles/system_admin')
  async grantSystemAdmin(
    @CurrentSession() session: AuthenticatedSession,
    @Param('accountId') accountId: string,
  ) {
    return this.platformAdminService.grantSystemAdmin(
      session.accountId,
      accountId,
    );
  }

  @Delete('accounts/:accountId/platform-roles/system_admin')
  async revokeSystemAdmin(
    @CurrentSession() session: AuthenticatedSession,
    @Param('accountId') accountId: string,
  ) {
    return this.platformAdminService.revokeSystemAdmin(
      session.accountId,
      accountId,
    );
  }

  @Get('institutions/:institutionId/admins')
  async listInstitutionAdmins(@Param('institutionId') institutionId: string) {
    const admins =
      await this.platformAdminService.listInstitutionAdmins(institutionId);
    return { admins };
  }

  @Post('institutions/:institutionId/admins')
  @HttpCode(HttpStatus.CREATED)
  async appointInstitutionAdmin(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
    @Body() rawBody: unknown,
  ) {
    const parsed = AppointInstitutionAdminBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid institution admin appointment payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    return this.platformAdminService.appointInstitutionAdmin(
      session.accountId,
      institutionId,
      parsed.data,
    );
  }

  @Delete('institutions/:institutionId/admins/:accountId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeInstitutionAdmin(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
    @Param('accountId') accountId: string,
  ): Promise<void> {
    await this.platformAdminService.revokeInstitutionAdmin(
      session.accountId,
      institutionId,
      accountId,
    );
  }

  @Get('membership-requests')
  async listAdminMembershipRequests(
    @Query('status') rawStatus?: string,
    @Query('institutionId') institutionId?: string,
  ) {
    const parsedStatus = RequestStatusQuerySchema.safeParse(
      rawStatus || undefined,
    );
    if (!parsedStatus.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid status filter.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const requests =
      await this.platformAdminService.listAdminMembershipRequests({
        status: parsedStatus.data,
        institutionId: institutionId || undefined,
      });
    return { requests };
  }

  @Post('membership-requests/:requestId/approve')
  @HttpCode(HttpStatus.OK)
  async approveAdminMembershipRequest(
    @CurrentSession() session: AuthenticatedSession,
    @Param('requestId') requestId: string,
  ) {
    return this.platformAdminService.approveAdminMembershipRequest(
      session.accountId,
      requestId,
    );
  }

  @Post('membership-requests/:requestId/reject')
  @HttpCode(HttpStatus.OK)
  async rejectAdminMembershipRequest(
    @CurrentSession() session: AuthenticatedSession,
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

    return this.platformAdminService.rejectAdminMembershipRequest(
      session.accountId,
      requestId,
      parsed.data?.rejectionReason ?? null,
    );
  }

  @Get('audit-logs')
  async listAuditLogs(
    @Query('scope') rawScope?: string,
    @Query('institutionId') institutionId?: string,
    @Query('limit') rawLimit?: string,
  ) {
    const parsedScope = AuditScopeQuerySchema.safeParse(rawScope || undefined);
    if (!parsedScope.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid audit scope filter.',
        HttpStatus.BAD_REQUEST,
      );
    }

    let limit: number | undefined;
    if (rawLimit !== undefined && rawLimit !== '') {
      const parsedLimit = Number.parseInt(rawLimit, 10);
      if (!Number.isFinite(parsedLimit) || parsedLimit < 1 || parsedLimit > 200) {
        throw new ApiHttpException(
          ApiErrorCode.VALIDATION_ERROR,
          'limit must be an integer between 1 and 200.',
          HttpStatus.BAD_REQUEST,
        );
      }
      limit = parsedLimit;
    }

    const logs = await this.platformAdminService.listAuditLogs({
      scope: parsedScope.data,
      institutionId: institutionId || undefined,
      limit,
    });
    return { logs };
  }
}
