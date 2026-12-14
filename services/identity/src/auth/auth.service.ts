import { createHash, randomBytes } from 'node:crypto';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { ApiErrorCode, ApiHttpException } from '../common/api-error';
import {
  isFixtureAllowedEnvironment,
  RUNTIME_CONFIG,
  type RuntimeConfig,
} from '../config/runtime-config';
import { IDENTITY_DB, type IdentityDatabase } from '../db/database.module';
import {
  accounts,
  type AccountStatus,
  type PlatformRoleKey,
  platformRoleAssignments,
  type SessionAudience,
  sessions,
} from '../db/schema';
import { hasReservedFixtureUuid } from '../fixtures/fixture-definitions';
import { isPgUniqueViolation } from '../common/pg-errors';
import { hashPassword, verifyPassword } from './password';

export interface AuthenticatedSession {
  sessionId: string;
  accountId: string;
  audience: SessionAudience;
  expiresAt: Date;
  email: string;
  displayName: string;
  status: AccountStatus;
  platformRoles: PlatformRoleKey[];
}

export interface CreatedSessionResult {
  rawToken: string;
  sessionId: string;
  accountId: string;
  audience: SessionAudience;
  expiresAt: Date;
}

export function generateOpaqueSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashSessionToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(IDENTITY_DB) private readonly db: IdentityDatabase,
    @Inject(RUNTIME_CONFIG) private readonly config: RuntimeConfig,
  ) {}

  private isFixtureAuthenticationActive(): boolean {
    return (
      isFixtureAllowedEnvironment(this.config.appEnv) &&
      this.config.enableDevFixtures
    );
  }

  private assertFixtureLoginAllowed(account: {
    id: string;
    isDevFixture: boolean;
  }): void {
    const isFixtureAccount =
      account.isDevFixture || hasReservedFixtureUuid(account.id);
    if (isFixtureAccount && !this.isFixtureAuthenticationActive()) {
      throw new ApiHttpException(
        ApiErrorCode.FIXTURE_AUTH_DISABLED,
        'Development fixture authentication is disabled in this environment.',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  async registerAccount(params: {
    email: string;
    password: string;
    displayName: string;
    audience: 'user_portal' | 'mobile';
  }): Promise<CreatedSessionResult> {
    const emailTrimmed = params.email.trim();
    const emailNormalized = emailTrimmed.toLowerCase();
    const displayNameTrimmed = params.displayName.trim();
    const passwordHash = await hashPassword(params.password);

    let createdAccountId: string;
    try {
      const [createdAccount] = await this.db
        .insert(accounts)
        .values({
          email: emailTrimmed,
          emailNormalized,
          displayName: displayNameTrimmed,
          passwordHash,
          status: 'ACTIVE',
          isDevFixture: false,
        })
        .returning({ id: accounts.id });

      if (!createdAccount) {
        throw new ApiHttpException(
          ApiErrorCode.INTERNAL_SERVER_ERROR,
          'Unable to create account.',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
      createdAccountId = createdAccount.id;
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ApiHttpException(
          ApiErrorCode.EMAIL_ALREADY_EXISTS,
          'An account with this email address already exists.',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }

    const rawToken = generateOpaqueSessionToken();
    const tokenHash = hashSessionToken(rawToken);
    const expiresAt = new Date(Date.now() + this.config.sessionTtlSeconds * 1000);

    const [createdSession] = await this.db
      .insert(sessions)
      .values({
        accountId: createdAccountId,
        tokenHash,
        audience: params.audience,
        expiresAt,
      })
      .returning({
        id: sessions.id,
        accountId: sessions.accountId,
        audience: sessions.audience,
        expiresAt: sessions.expiresAt,
      });

    if (!createdSession) {
      throw new ApiHttpException(
        ApiErrorCode.INTERNAL_SERVER_ERROR,
        'Unable to create session.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      rawToken,
      sessionId: createdSession.id,
      accountId: createdSession.accountId,
      audience: createdSession.audience,
      expiresAt: createdSession.expiresAt,
    };
  }

  async loginWithPassword(params: {
    email: string;
    password: string;
    audience: SessionAudience;
  }): Promise<CreatedSessionResult> {
    const emailNormalized = params.email.trim().toLowerCase();

    const [account] = await this.db
      .select()
      .from(accounts)
      .where(eq(accounts.emailNormalized, emailNormalized))
      .limit(1);

    if (!account) {
      throw new ApiHttpException(
        ApiErrorCode.INVALID_CREDENTIALS,
        'Invalid email or password.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    this.assertFixtureLoginAllowed(account);

    if (account.status !== 'ACTIVE') {
      throw new ApiHttpException(
        ApiErrorCode.ACCOUNT_SUSPENDED,
        'This account is currently suspended.',
        HttpStatus.FORBIDDEN,
      );
    }

    if (!account.passwordHash) {
      throw new ApiHttpException(
        ApiErrorCode.INVALID_CREDENTIALS,
        'Invalid email or password.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const passwordValid = await verifyPassword(
      params.password,
      account.passwordHash,
    );
    if (!passwordValid) {
      throw new ApiHttpException(
        ApiErrorCode.INVALID_CREDENTIALS,
        'Invalid email or password.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (params.audience === 'platform_admin') {
      const platformAssignments = await this.db
        .select({ roleKey: platformRoleAssignments.roleKey })
        .from(platformRoleAssignments)
        .where(eq(platformRoleAssignments.accountId, account.id));

      const hasSystemAdmin = platformAssignments.some(
        (assignment) => assignment.roleKey === 'system_admin',
      );
      if (!hasSystemAdmin) {
        throw new ApiHttpException(
          ApiErrorCode.PLATFORM_ROLE_REQUIRED,
          'A platform administrator role is required for this portal.',
          HttpStatus.FORBIDDEN,
        );
      }
    }

    const rawToken = generateOpaqueSessionToken();
    const tokenHash = hashSessionToken(rawToken);
    const ttlSeconds =
      params.audience === 'platform_admin'
        ? this.config.adminSessionTtlSeconds
        : this.config.sessionTtlSeconds;
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    const [created] = await this.db
      .insert(sessions)
      .values({
        accountId: account.id,
        tokenHash,
        audience: params.audience,
        expiresAt,
      })
      .returning({
        id: sessions.id,
        accountId: sessions.accountId,
        audience: sessions.audience,
        expiresAt: sessions.expiresAt,
      });

    if (!created) {
      throw new ApiHttpException(
        ApiErrorCode.INTERNAL_SERVER_ERROR,
        'Unable to create session.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      rawToken,
      sessionId: created.id,
      accountId: created.accountId,
      audience: created.audience,
      expiresAt: created.expiresAt,
    };
  }

  async resolveSession(rawToken: string): Promise<AuthenticatedSession> {
    const tokenHash = hashSessionToken(rawToken);

    const rows = await this.db
      .select({
        sessionId: sessions.id,
        accountId: sessions.accountId,
        audience: sessions.audience,
        expiresAt: sessions.expiresAt,
        revokedAt: sessions.revokedAt,
        email: accounts.email,
        displayName: accounts.displayName,
        status: accounts.status,
        isDevFixture: accounts.isDevFixture,
      })
      .from(sessions)
      .innerJoin(accounts, eq(sessions.accountId, accounts.id))
      .where(eq(sessions.tokenHash, tokenHash))
      .limit(1);

    const row = rows[0];
    if (!row || row.revokedAt !== null) {
      throw new ApiHttpException(
        ApiErrorCode.UNAUTHENTICATED,
        'Authentication is required.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (row.expiresAt.getTime() <= Date.now()) {
      throw new ApiHttpException(
        ApiErrorCode.SESSION_EXPIRED,
        'Your session has expired.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    this.assertFixtureLoginAllowed({
      id: row.accountId,
      isDevFixture: row.isDevFixture,
    });

    if (row.status !== 'ACTIVE') {
      throw new ApiHttpException(
        ApiErrorCode.ACCOUNT_SUSPENDED,
        'This account is currently suspended.',
        HttpStatus.FORBIDDEN,
      );
    }

    const platformRows = await this.db
      .select({ roleKey: platformRoleAssignments.roleKey })
      .from(platformRoleAssignments)
      .where(eq(platformRoleAssignments.accountId, row.accountId));

    await this.db
      .update(sessions)
      .set({ lastSeenAt: new Date() })
      .where(eq(sessions.id, row.sessionId));

    return {
      sessionId: row.sessionId,
      accountId: row.accountId,
      audience: row.audience,
      expiresAt: row.expiresAt,
      email: row.email,
      displayName: row.displayName,
      status: row.status,
      platformRoles: platformRows.map((entry) => entry.roleKey),
    };
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.id, sessionId)));
  }
}
