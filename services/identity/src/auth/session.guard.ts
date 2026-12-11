import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ApiErrorCode, ApiHttpException } from '../common/api-error';
import type { PlatformRoleKey, SessionAudience } from '../db/schema';
import { AuthService, type AuthenticatedSession } from './auth.service';
import {
  ADMIN_SESSION_COOKIE,
  SESSION_PORTAL_HEADER,
  USER_SESSION_COOKIE,
} from './session.constants';

export const ALLOWED_AUDIENCES_KEY = 'identity_allowed_audiences';
export const REQUIRED_PLATFORM_ROLE_KEY = 'identity_required_platform_role';

export const AllowAudiences = (...audiences: SessionAudience[]) =>
  SetMetadata(ALLOWED_AUDIENCES_KEY, audiences);

export const RequirePlatformRole = (role: PlatformRoleKey) =>
  SetMetadata(REQUIRED_PLATFORM_ROLE_KEY, role);

export interface AuthenticatedRequest extends Request {
  identitySession?: AuthenticatedSession;
}

export const CurrentSession = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedSession => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.identitySession) {
      throw new ApiHttpException(
        ApiErrorCode.UNAUTHENTICATED,
        'Authentication is required.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    return request.identitySession;
  },
);

function extractToken(
  request: Request,
  allowedAudiences: readonly SessionAudience[],
): { token: string; transport: 'bearer' | 'user_cookie' | 'admin_cookie' } | null {
  const authHeader = request.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token.length > 0) {
      return { token, transport: 'bearer' };
    }
  }

  const cookies = (request.cookies ?? {}) as Record<string, unknown>;
  const adminCookie =
    typeof cookies[ADMIN_SESSION_COOKIE] === 'string' &&
    cookies[ADMIN_SESSION_COOKIE].length > 0
      ? cookies[ADMIN_SESSION_COOKIE]
      : null;
  const userCookie =
    typeof cookies[USER_SESSION_COOKIE] === 'string' &&
    cookies[USER_SESSION_COOKIE].length > 0
      ? cookies[USER_SESSION_COOKIE]
      : null;

  const portalHeaderRaw = request.headers[SESSION_PORTAL_HEADER];
  const portalHint =
    typeof portalHeaderRaw === 'string' ? portalHeaderRaw.trim() : undefined;

  if (portalHint === 'platform_admin' && adminCookie) {
    return { token: adminCookie, transport: 'admin_cookie' };
  }
  if (portalHint === 'user_portal' && userCookie) {
    return { token: userCookie, transport: 'user_cookie' };
  }

  const requiresOnlyAdmin =
    allowedAudiences.length === 1 && allowedAudiences[0] === 'platform_admin';

  if (requiresOnlyAdmin) {
    if (adminCookie) {
      return { token: adminCookie, transport: 'admin_cookie' };
    }
    if (userCookie) {
      return { token: userCookie, transport: 'user_cookie' };
    }
    return null;
  }

  if (userCookie) {
    return { token: userCookie, transport: 'user_cookie' };
  }
  if (adminCookie) {
    return { token: adminCookie, transport: 'admin_cookie' };
  }

  return null;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const allowedAudiences = this.reflector.getAllAndOverride<
      SessionAudience[] | undefined
    >(ALLOWED_AUDIENCES_KEY, [context.getHandler(), context.getClass()]) ?? [
      'user_portal',
      'platform_admin',
      'mobile',
    ];

    const requiredPlatformRole = this.reflector.getAllAndOverride<
      PlatformRoleKey | undefined
    >(REQUIRED_PLATFORM_ROLE_KEY, [context.getHandler(), context.getClass()]);

    const extracted = extractToken(request, allowedAudiences);
    if (!extracted) {
      throw new ApiHttpException(
        ApiErrorCode.UNAUTHENTICATED,
        'Authentication is required.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const session = await this.authService.resolveSession(extracted.token);

    if (extracted.transport === 'bearer' && session.audience !== 'mobile') {
      throw new ApiHttpException(
        ApiErrorCode.SESSION_AUDIENCE_MISMATCH,
        'Bearer authentication requires a mobile session token.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (
      extracted.transport === 'admin_cookie' &&
      session.audience !== 'platform_admin'
    ) {
      throw new ApiHttpException(
        ApiErrorCode.SESSION_AUDIENCE_MISMATCH,
        'Session audience does not match cookie transport.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (
      extracted.transport === 'user_cookie' &&
      session.audience !== 'user_portal'
    ) {
      throw new ApiHttpException(
        ApiErrorCode.SESSION_AUDIENCE_MISMATCH,
        'Session audience does not match cookie transport.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (!allowedAudiences.includes(session.audience)) {
      throw new ApiHttpException(
        ApiErrorCode.SESSION_AUDIENCE_MISMATCH,
        'Your current session portal is not permitted to access this resource.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (
      requiredPlatformRole &&
      !session.platformRoles.includes(requiredPlatformRole)
    ) {
      throw new ApiHttpException(
        ApiErrorCode.PLATFORM_ROLE_REQUIRED,
        'A platform administrator role is required for this operation.',
        HttpStatus.FORBIDDEN,
      );
    }

    request.identitySession = session;
    return true;
  }
}
