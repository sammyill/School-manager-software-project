import { Controller, Get, UseGuards } from '@nestjs/common';
import type { AuthenticatedSession } from '../auth/auth.service';
import {
  AllowAudiences,
  CurrentSession,
  RequirePlatformRole,
  SessionGuard,
} from '../auth/session.guard';
import { resolvePlatformPermissions } from '../rbac/catalog';

@Controller('platform')
@UseGuards(SessionGuard)
@AllowAudiences('platform_admin')
@RequirePlatformRole('system_admin')
export class PlatformSessionController {
  @Get('session')
  getPlatformSession(@CurrentSession() session: AuthenticatedSession) {
    return {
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
    };
  }
}
