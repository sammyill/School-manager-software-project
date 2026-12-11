import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import type { AuthenticatedSession } from '../auth/auth.service';
import {
  AllowAudiences,
  CurrentSession,
  SessionGuard,
} from '../auth/session.guard';
import { IdentityService } from './identity.service';

@Controller('me')
@UseGuards(SessionGuard)
export class MeController {
  constructor(private readonly identityService: IdentityService) {}

  @Get()
  @AllowAudiences('user_portal', 'platform_admin', 'mobile')
  getMe(@CurrentSession() session: AuthenticatedSession) {
    return this.identityService.getMe(session);
  }

  @Get('memberships/:institutionId')
  @AllowAudiences('user_portal', 'mobile')
  getMyMembership(
    @CurrentSession() session: AuthenticatedSession,
    @Param('institutionId') institutionId: string,
  ) {
    return this.identityService.getMyMembership(session, institutionId);
  }
}
