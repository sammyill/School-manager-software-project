import { Module } from '@nestjs/common';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { SessionGuard } from './auth/session.guard';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './db/database.module';
import { FixturesModule } from './fixtures/fixtures.module';
import { HealthController } from './health/health.controller';
import { IdentityService } from './identity/identity.service';
import { MeController } from './identity/me.controller';
import { PlatformSessionController } from './platform/platform-session.controller';

@Module({
  imports: [ConfigModule, DatabaseModule, FixturesModule],
  controllers: [
    HealthController,
    AuthController,
    MeController,
    PlatformSessionController,
  ],
  providers: [AuthService, IdentityService, SessionGuard],
})
export class AppModule {}
