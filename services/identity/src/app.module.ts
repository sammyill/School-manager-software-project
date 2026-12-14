import { Module } from '@nestjs/common';
import { AuditService } from './audit/audit.service';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { SessionGuard } from './auth/session.guard';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './db/database.module';
import { FixturesModule } from './fixtures/fixtures.module';
import { HealthController } from './health/health.controller';
import { IdentityService } from './identity/identity.service';
import { MeController } from './identity/me.controller';
import { InstitutionAdminController } from './institutions/institution-admin.controller';
import { InstitutionAdminService } from './institutions/institution-admin.service';
import { MeRequestsController } from './onboarding/me-requests.controller';
import { MembershipRequestsService } from './onboarding/membership-requests.service';
import { PublicInstitutionsController } from './onboarding/public-institutions.controller';
import { PlatformAdminController } from './platform/platform-admin.controller';
import { PlatformAdminService } from './platform/platform-admin.service';
import { PlatformSessionController } from './platform/platform-session.controller';

@Module({
  imports: [ConfigModule, DatabaseModule, FixturesModule],
  controllers: [
    HealthController,
    AuthController,
    MeController,
    MeRequestsController,
    PublicInstitutionsController,
    InstitutionAdminController,
    PlatformSessionController,
    PlatformAdminController,
  ],
  providers: [
    AuditService,
    AuthService,
    IdentityService,
    MembershipRequestsService,
    InstitutionAdminService,
    PlatformAdminService,
    SessionGuard,
  ],
})
export class AppModule {}
