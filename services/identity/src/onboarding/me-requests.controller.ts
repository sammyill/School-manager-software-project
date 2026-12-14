import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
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
import { MembershipRequestsService } from './membership-requests.service';

const CreateMembershipRequestSchema = z.object({
  institutionId: z.string().uuid(),
  requestedRoleKey: z.enum(['institution_admin', 'teacher', 'student']),
  localAlias: z.string().trim().max(120).nullable().optional(),
  note: z.string().trim().max(500).nullable().optional(),
});

@Controller('me/membership-requests')
@UseGuards(SessionGuard)
@AllowAudiences('user_portal', 'mobile')
export class MeRequestsController {
  constructor(
    private readonly membershipRequestsService: MembershipRequestsService,
  ) {}

  @Get()
  async listMyRequests(@CurrentSession() session: AuthenticatedSession) {
    const requests = await this.membershipRequestsService.listMyRequests(
      session.accountId,
    );
    return { requests };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createMyRequest(
    @CurrentSession() session: AuthenticatedSession,
    @Body() rawBody: unknown,
  ) {
    const parsed = CreateMembershipRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid membership request payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    return this.membershipRequestsService.createMyRequest(
      session.accountId,
      parsed.data,
    );
  }

  @Delete(':requestId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async cancelMyRequest(
    @CurrentSession() session: AuthenticatedSession,
    @Param('requestId') requestId: string,
  ): Promise<void> {
    await this.membershipRequestsService.cancelMyRequest(
      session.accountId,
      requestId,
    );
  }
}
