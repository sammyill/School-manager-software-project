import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { ApiErrorCode, ApiHttpException } from '../common/api-error';
import { RUNTIME_CONFIG, type RuntimeConfig } from '../config/runtime-config';
import { IdentityService } from '../identity/identity.service';
import { AuthService, type AuthenticatedSession } from './auth.service';
import {
  ADMIN_SESSION_COOKIE,
  USER_SESSION_COOKIE,
} from './session.constants';
import {
  AllowAudiences,
  CurrentSession,
  SessionGuard,
} from './session.guard';

const UserLoginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  clientType: z.enum(['web', 'mobile']).optional().default('web'),
});

const RegisterBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(1).max(120),
  clientType: z.enum(['web', 'mobile']).optional().default('web'),
});

const AdminLoginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly identityService: IdentityService,
    @Inject(RUNTIME_CONFIG) private readonly config: RuntimeConfig,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async loginUser(
    @Body() rawBody: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    const parsed = UserLoginBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid login payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    const audience =
      parsed.data.clientType === 'mobile' ? 'mobile' : 'user_portal';

    const created = await this.authService.loginWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
      audience,
    });

    if (audience === 'user_portal') {
      response.cookie(USER_SESSION_COOKIE, created.rawToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: this.config.cookieSecure,
        path: '/',
        expires: created.expiresAt,
      });
    }

    const resolvedSession = await this.authService.resolveSession(
      created.rawToken,
    );
    const profile = await this.identityService.getMe(resolvedSession);

    return {
      ...profile,
      ...(audience === 'mobile' ? { accessToken: created.rawToken } : {}),
    };
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async registerUser(
    @Body() rawBody: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    const parsed = RegisterBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid registration payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    const audience =
      parsed.data.clientType === 'mobile' ? 'mobile' : 'user_portal';

    const created = await this.authService.registerAccount({
      email: parsed.data.email,
      password: parsed.data.password,
      displayName: parsed.data.displayName,
      audience,
    });

    if (audience === 'user_portal') {
      response.cookie(USER_SESSION_COOKIE, created.rawToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: this.config.cookieSecure,
        path: '/',
        expires: created.expiresAt,
      });
    }

    const resolvedSession = await this.authService.resolveSession(
      created.rawToken,
    );
    const profile = await this.identityService.getMe(resolvedSession);

    return {
      ...profile,
      ...(audience === 'mobile' ? { accessToken: created.rawToken } : {}),
    };
  }

  @Post('admin/login')
  @HttpCode(HttpStatus.OK)
  async loginPlatformAdmin(
    @Body() rawBody: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    const parsed = AdminLoginBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ApiHttpException(
        ApiErrorCode.VALIDATION_ERROR,
        'Invalid login payload.',
        HttpStatus.BAD_REQUEST,
        { issues: parsed.error.issues.map((i) => i.message) },
      );
    }

    const created = await this.authService.loginWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
      audience: 'platform_admin',
    });

    response.cookie(ADMIN_SESSION_COOKIE, created.rawToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.cookieSecure,
      path: '/',
      expires: created.expiresAt,
    });

    const resolvedSession = await this.authService.resolveSession(
      created.rawToken,
    );
    return this.identityService.getMe(resolvedSession);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(SessionGuard)
  @AllowAudiences('user_portal', 'platform_admin', 'mobile')
  async logout(
    @CurrentSession() session: AuthenticatedSession,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.authService.revokeSession(session.sessionId);

    if (session.audience === 'platform_admin') {
      response.clearCookie(ADMIN_SESSION_COOKIE, {
        httpOnly: true,
        sameSite: 'lax',
        secure: this.config.cookieSecure,
        path: '/',
      });
    } else if (session.audience === 'user_portal') {
      response.clearCookie(USER_SESSION_COOKIE, {
        httpOnly: true,
        sameSite: 'lax',
        secure: this.config.cookieSecure,
        path: '/',
      });
    }
  }
}
