import 'dotenv/config';
import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Pool } from 'pg';
import request from 'supertest';
import { createIdentityApp } from '../../src/app-factory';
import { hashPassword } from '../../src/auth/password';
import {
  ADMIN_SESSION_COOKIE,
  SESSION_PORTAL_HEADER,
  USER_SESSION_COOKIE,
} from '../../src/auth/session.constants';
import {
  DEFAULT_DEV_FIXTURE_PASSWORD,
  parseRuntimeConfig,
} from '../../src/config/runtime-config';
import { createDatabaseClient } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrate';
import {
  accounts,
  fixtureBatches,
  institutions,
} from '../../src/db/schema';
import {
  FIXTURE_INSTITUTIONS,
} from '../../src/fixtures/fixture-definitions';
import { seedDevelopmentFixtures } from '../../src/fixtures/fixture-seeder';
import { runStartupGuard } from '../../src/fixtures/startup-guard';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/school_manager_identity_test';

function extractCookie(setCookieHeader: string[] | string | undefined, name: string): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const match = list.find((item) => item.startsWith(`${name}=`));
  if (!match) {
    throw new Error(`Expected Set-Cookie header for ${name}, got: ${JSON.stringify(list)}`);
  }
  return match.split(';')[0]!;
}

async function truncateAllTables(pool: Pool): Promise<void> {
  await pool.query(`
    TRUNCATE TABLE
      "audit_logs",
      "sessions",
      "membership_requests",
      "institution_role_assignments",
      "platform_role_assignments",
      "memberships",
      "institutions",
      "accounts",
      "fixture_batches"
    CASCADE;
  `);
}

describe('Identity service integration (PostgreSQL)', () => {
  const originalEnv = { ...process.env };
  let pool: Pool;

  beforeAll(async () => {
    const client = createDatabaseClient(TEST_DB_URL);
    pool = client.pool;
    await runMigrations(client.db);
  });

  afterAll(async () => {
    process.env = { ...originalEnv };
    await pool.end();
  });

  beforeEach(async () => {
    process.env = { ...originalEnv };
    await truncateAllTables(pool);
  });

  async function bootApp(overrides: Record<string, string>): Promise<INestApplication> {
    process.env = {
      ...originalEnv,
      DATABASE_URL: TEST_DB_URL,
      APP_ENV: 'development',
      ENABLE_DEV_FIXTURES: 'true',
      DEV_FIXTURE_PASSWORD: DEFAULT_DEV_FIXTURE_PASSWORD,
      COOKIE_SECURE: 'false',
      ...overrides,
    };
    return createIdentityApp();
  }

  it('seeds two institutions and six fictional accounts idempotently without losing developer-created data', async () => {
    const client = createDatabaseClient(TEST_DB_URL);
    const config = parseRuntimeConfig({
      APP_ENV: 'development',
      ENABLE_DEV_FIXTURES: 'true',
      DEV_FIXTURE_PASSWORD: DEFAULT_DEV_FIXTURE_PASSWORD,
      DATABASE_URL: TEST_DB_URL,
    });

    try {
      await seedDevelopmentFixtures(client.db, config);

      await client.db.insert(accounts).values({
        email: 'custom.dev@example.org',
        emailNormalized: 'custom.dev@example.org',
        displayName: 'Custom Developer User',
        passwordHash: await hashPassword('custom-pass-123!'),
        status: 'ACTIVE',
        isDevFixture: false,
      });

      // Second seed run must be idempotent and keep custom account intact.
      await seedDevelopmentFixtures(client.db, config);

      const allInstitutions = await client.db.select().from(institutions);
      const allAccounts = await client.db.select().from(accounts);
      const allBatches = await client.db.select().from(fixtureBatches);

      expect(allInstitutions).toHaveLength(2);
      expect(allAccounts).toHaveLength(7);
      expect(allBatches).toHaveLength(1);
    } finally {
      await client.pool.end();
    }
  });

  it('supports cross-institution sign-in, strict institution scoping, platform admin audience isolation, and mobile Bearer auth', async () => {
    const app = await bootApp({});
    const httpServer = app.getHttpServer();
    const smartId = FIXTURE_INSTITUTIONS[0]!.id;
    const turismoId = FIXTURE_INSTITUTIONS[1]!.id;

    try {
      // 1. Health check
      const healthRes = await request(httpServer).get('/api/v1/health').expect(200);
      expect(healthRes.body).toEqual({
        status: 'ok',
        service: 'identity',
        environment: 'development',
      });

      // 2. Cross-institution member signs in once and sees distinct roles & aliases per ITS
      const multiLogin = await request(httpServer)
        .post('/api/v1/auth/login')
        .send({
          email: 'multi.member@dev.schoolmanager.local',
          password: DEFAULT_DEV_FIXTURE_PASSWORD,
        })
        .expect(200);

      const multiCookie = extractCookie(
        multiLogin.headers['set-cookie'],
        USER_SESSION_COOKIE,
      );
      expect(multiLogin.body.platform.roles).toEqual([]);
      expect(multiLogin.body.memberships).toHaveLength(2);

      const smartMembership = await request(httpServer)
        .get(`/api/v1/me/memberships/${smartId}`)
        .set('Cookie', [multiCookie])
        .expect(200);
      expect(smartMembership.body.institution.name).toBe('ITS Smart Academy');
      expect(smartMembership.body.localAlias).toBe('Prof. Rossi');
      expect(smartMembership.body.roles).toEqual(['teacher']);

      const turismoMembership = await request(httpServer)
        .get(`/api/v1/me/memberships/${turismoId}`)
        .set('Cookie', [multiCookie])
        .expect(200);
      expect(turismoMembership.body.institution.name).toBe('ITS Turismo Marche');
      expect(turismoMembership.body.localAlias).toBe('M. Rossi (Studente)');
      expect(turismoMembership.body.roles).toEqual(['student']);

      // 3. Smart student cannot read ITS Turismo Marche membership
      const studentLogin = await request(httpServer)
        .post('/api/v1/auth/login')
        .send({
          email: 'student.smart@dev.schoolmanager.local',
          password: DEFAULT_DEV_FIXTURE_PASSWORD,
        })
        .expect(200);
      const studentCookie = extractCookie(
        studentLogin.headers['set-cookie'],
        USER_SESSION_COOKIE,
      );

      expect(studentLogin.body.memberships).toHaveLength(1);
      expect(studentLogin.body.memberships[0].institution.id).toBe(smartId);

      const deniedCrossInst = await request(httpServer)
        .get(`/api/v1/me/memberships/${turismoId}`)
        .set('Cookie', [studentCookie])
        .expect(403);
      expect(deniedCrossInst.body.error.code).toBe('INSTITUTION_ACCESS_DENIED');

      // 4. Institution admin cannot sign in to platform admin portal
      const nonSysAdminLogin = await request(httpServer)
        .post('/api/v1/auth/admin/login')
        .send({
          email: 'admin.smart@dev.schoolmanager.local',
          password: DEFAULT_DEV_FIXTURE_PASSWORD,
        })
        .expect(403);
      expect(nonSysAdminLogin.body.error.code).toBe('PLATFORM_ROLE_REQUIRED');

      // 5. System administrator signs in on admin portal with separate cookie and zero institution memberships
      const sysAdminLogin = await request(httpServer)
        .post('/api/v1/auth/admin/login')
        .send({
          email: 'sysadmin@dev.schoolmanager.local',
          password: DEFAULT_DEV_FIXTURE_PASSWORD,
        })
        .expect(200);
      const adminCookie = extractCookie(
        sysAdminLogin.headers['set-cookie'],
        ADMIN_SESSION_COOKIE,
      );
      expect(sysAdminLogin.body.session.audience).toBe('platform_admin');
      expect(sysAdminLogin.body.platform.roles).toEqual(['system_admin']);
      expect(sysAdminLogin.body.memberships).toEqual([]);

      await request(httpServer)
        .get('/api/v1/platform/session')
        .set('Cookie', [adminCookie])
        .expect(200);

      // 6. Audience separation: sysadmin signed into user_portal CANNOT access /api/v1/platform/session
      const sysAdminUserLogin = await request(httpServer)
        .post('/api/v1/auth/login')
        .send({
          email: 'sysadmin@dev.schoolmanager.local',
          password: DEFAULT_DEV_FIXTURE_PASSWORD,
        })
        .expect(200);
      const sysAdminUserCookie = extractCookie(
        sysAdminUserLogin.headers['set-cookie'],
        USER_SESSION_COOKIE,
      );

      const audienceMismatch = await request(httpServer)
        .get('/api/v1/platform/session')
        .set('Cookie', [sysAdminUserCookie])
        .expect(403);
      expect(audienceMismatch.body.error.code).toBe('SESSION_AUDIENCE_MISMATCH');

      // 7. Dual cookie coexistence in same browser (student in web + sysadmin in admin portal)
      const adminInDualBrowser = await request(httpServer)
        .get('/api/v1/me')
        .set('Cookie', [studentCookie, adminCookie])
        .set(SESSION_PORTAL_HEADER, 'platform_admin')
        .expect(200);
      expect(adminInDualBrowser.body.account.email).toBe(
        'sysadmin@dev.schoolmanager.local',
      );

      const studentInDualBrowser = await request(httpServer)
        .get(`/api/v1/me/memberships/${smartId}`)
        .set('Cookie', [studentCookie, adminCookie])
        .expect(200);
      expect(studentInDualBrowser.body.localAlias).toBe('L. Bianchi');

      // 8. Mobile Bearer flow and immediate logout revocation
      const mobileLogin = await request(httpServer)
        .post('/api/v1/auth/login')
        .send({
          email: 'student.turismo@dev.schoolmanager.local',
          password: DEFAULT_DEV_FIXTURE_PASSWORD,
          clientType: 'mobile',
        })
        .expect(200);

      expect(typeof mobileLogin.body.accessToken).toBe('string');
      const token = mobileLogin.body.accessToken as string;

      await request(httpServer)
        .get(`/api/v1/me/memberships/${turismoId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const mobileOnPlatform = await request(httpServer)
        .get('/api/v1/platform/session')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
      expect(mobileOnPlatform.body.error.code).toBe('SESSION_AUDIENCE_MISMATCH');

      await request(httpServer)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(204);

      const afterLogout = await request(httpServer)
        .get('/api/v1/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
      expect(afterLogout.body.error.code).toBe('UNAUTHENTICATED');
    } finally {
      await app.close();
    }
  });

  it('disables fixture login when ENABLE_DEV_FIXTURES=false while still allowing non-fixture accounts', async () => {
    const client = createDatabaseClient(TEST_DB_URL);
    try {
      await seedDevelopmentFixtures(
        client.db,
        parseRuntimeConfig({
          APP_ENV: 'development',
          ENABLE_DEV_FIXTURES: 'true',
          DEV_FIXTURE_PASSWORD: DEFAULT_DEV_FIXTURE_PASSWORD,
          DATABASE_URL: TEST_DB_URL,
        }),
      );

      await client.db.insert(accounts).values({
        email: 'real.pilot@example.org',
        emailNormalized: 'real.pilot@example.org',
        displayName: 'Real Pilot User',
        passwordHash: await hashPassword('real-user-pass-2026!'),
        status: 'ACTIVE',
        isDevFixture: false,
      });
    } finally {
      await client.pool.end();
    }

    const app = await bootApp({
      APP_ENV: 'development',
      ENABLE_DEV_FIXTURES: 'false',
    });

    try {
      const fixtureDenied = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: 'student.smart@dev.schoolmanager.local',
          password: DEFAULT_DEV_FIXTURE_PASSWORD,
        })
        .expect(403);
      expect(fixtureDenied.body.error.code).toBe('FIXTURE_AUTH_DISABLED');

      const realLogin = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: 'real.pilot@example.org',
          password: 'real-user-pass-2026!',
        })
        .expect(200);
      expect(realLogin.body.account.email).toBe('real.pilot@example.org');
    } finally {
      await app.close();
    }
  });

  it('enforces fail-closed production startup guards against fixtures, partial copies, and unreachable DBs', async () => {
    // 1. Clean production DB without fixtures starts successfully
    const cleanProdApp = await bootApp({
      APP_ENV: 'production',
      ENABLE_DEV_FIXTURES: 'false',
    });
    await cleanProdApp.close();

    // 2. Production with ENABLE_DEV_FIXTURES=true fails immediately
    await expect(
      bootApp({
        APP_ENV: 'production',
        ENABLE_DEV_FIXTURES: 'true',
      }),
    ).rejects.toThrow(/ENABLE_DEV_FIXTURES=true/);

    // 3. Production against seeded fixture DB fails even with ENABLE_DEV_FIXTURES=false
    const client = createDatabaseClient(TEST_DB_URL);
    try {
      await seedDevelopmentFixtures(
        client.db,
        parseRuntimeConfig({
          APP_ENV: 'development',
          ENABLE_DEV_FIXTURES: 'true',
          DEV_FIXTURE_PASSWORD: DEFAULT_DEV_FIXTURE_PASSWORD,
          DATABASE_URL: TEST_DB_URL,
        }),
      );
    } finally {
      await client.pool.end();
    }

    await expect(
      bootApp({
        APP_ENV: 'production',
        ENABLE_DEV_FIXTURES: 'false',
      }),
    ).rejects.toThrow(/development fixture data detected/i);

    // 4. Partial fixture copy: wipe fixture_batches and clear boolean/batch markers,
    // leaving only one reserved fixture UUID row -> STILL detected!
    await pool.query('DELETE FROM "fixture_batches"');
    await pool.query('DELETE FROM "institution_role_assignments"');
    await pool.query('DELETE FROM "platform_role_assignments"');
    await pool.query('DELETE FROM "memberships"');
    await pool.query('DELETE FROM "institutions"');
    await pool.query(
      'UPDATE "accounts" SET "is_dev_fixture" = false, "fixture_batch_id" = NULL',
    );

    await expect(
      bootApp({
        APP_ENV: 'production',
        ENABLE_DEV_FIXTURES: 'false',
      }),
    ).rejects.toThrow(/reserved-ID record/i);

    // 5. Production fails closed when DB cannot be verified
    const unreachableClient = createDatabaseClient(
      'postgresql://postgres:postgres@127.0.0.1:1/nonexistent_db',
    );
    try {
      await expect(
        runStartupGuard({
          config: parseRuntimeConfig({
            APP_ENV: 'production',
            ENABLE_DEV_FIXTURES: 'false',
            DATABASE_URL:
              'postgresql://postgres:postgres@127.0.0.1:1/nonexistent_db',
          }),
          pool: unreachableClient.pool,
          db: unreachableClient.db,
        }),
      ).rejects.toThrow(/unable to verify identity database connectivity/i);
    } finally {
      await unreachableClient.pool.end();
    }
  });
});
