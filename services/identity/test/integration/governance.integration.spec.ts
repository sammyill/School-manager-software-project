import 'dotenv/config';
import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Pool } from 'pg';
import request from 'supertest';
import { createIdentityApp } from '../../src/app-factory';
import {
  ADMIN_SESSION_COOKIE,
  USER_SESSION_COOKIE,
} from '../../src/auth/session.constants';
import { DEFAULT_DEV_FIXTURE_PASSWORD } from '../../src/config/runtime-config';
import { createDatabaseClient } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrate';
import { FIXTURE_INSTITUTIONS } from '../../src/fixtures/fixture-definitions';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://school_manager_dev:school_manager_dev@localhost:5432/school_manager_identity_test';

function extractCookie(
  setCookieHeader: string[] | string | undefined,
  name: string,
): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const match = list.find((item) => item.startsWith(`${name}=`));
  if (!match) {
    throw new Error(
      `Expected Set-Cookie header for ${name}, got: ${JSON.stringify(list)}`,
    );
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

describe('Milestone 2 governance & onboarding integration (PostgreSQL)', () => {
  const originalEnv = { ...process.env };
  let pool: Pool;
  let app: INestApplication;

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
    process.env = {
      ...originalEnv,
      DATABASE_URL: TEST_DB_URL,
      APP_ENV: 'development',
      ENABLE_DEV_FIXTURES: 'true',
      DEV_FIXTURE_PASSWORD: DEFAULT_DEV_FIXTURE_PASSWORD,
      COOKIE_SECURE: 'false',
    };
    await truncateAllTables(pool);
    app = await createIdentityApp();
  });

  afterEach(async () => {
    await app.close();
  });

  async function loginAsSysAdmin(): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/admin/login')
      .send({
        email: 'sysadmin@dev.schoolmanager.local',
        password: DEFAULT_DEV_FIXTURE_PASSWORD,
      })
      .expect(200);
    return extractCookie(res.headers['set-cookie'], ADMIN_SESSION_COOKIE);
  }

  async function loginAsUser(
    email: string,
    password = DEFAULT_DEV_FIXTURE_PASSWORD,
  ): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);
    return extractCookie(res.headers['set-cookie'], USER_SESSION_COOKIE);
  }

  it('runs the full lifecycle: platform bootstrap -> self-registration -> public ITS discovery -> pending requests -> approvals -> audit log', async () => {
    const server = app.getHttpServer();
    const adminCookie = await loginAsSysAdmin();

    // 1. System Admin creates a brand new ITS institution
    const createdInst = await request(server)
      .post('/api/v1/platform/institutions')
      .set('Cookie', [adminCookie])
      .send({
        slug: 'its-nuove-tecnologie',
        name: 'ITS Nuove Tecnologie Marche',
      })
      .expect(201);
    const newInstId = createdInst.body.id as string;

    // Duplicate slug rejected
    const dupSlug = await request(server)
      .post('/api/v1/platform/institutions')
      .set('Cookie', [adminCookie])
      .send({
        slug: 'its-nuove-tecnologie',
        name: 'Duplicate Name',
      })
      .expect(409);
    expect(dupSlug.body.error.code).toBe('INSTITUTION_SLUG_CONFLICT');

    // 2. Public directory exposes active institutions (including the new one)
    const publicDir = await request(server)
      .get('/api/v1/institutions/public')
      .expect(200);
    expect(publicDir.body.institutions.map((i: { slug: string }) => i.slug)).toContain(
      'its-nuove-tecnologie',
    );

    // 3. New user self-registers with ZERO institution memberships and ZERO platform roles
    const regRes = await request(server)
      .post('/api/v1/auth/register')
      .send({
        email: 'chiara.ferrari@example.org',
        password: 'StrongPassword2026!',
        displayName: 'Chiara Ferrari',
      })
      .expect(201);

    const chiaraCookie = extractCookie(
      regRes.headers['set-cookie'],
      USER_SESSION_COOKIE,
    );
    expect(regRes.body.account.email).toBe('chiara.ferrari@example.org');
    expect(regRes.body.platform.roles).toEqual([]);
    expect(regRes.body.memberships).toEqual([]);

    // Duplicate email rejected
    const dupEmail = await request(server)
      .post('/api/v1/auth/register')
      .send({
        email: 'CHIARA.FERRARI@example.org',
        password: 'AnotherPassword123!',
        displayName: 'Duplicate Chiara',
      })
      .expect(409);
    expect(dupEmail.body.error.code).toBe('EMAIL_ALREADY_EXISTS');

    // 4. Chiara submits two requests:
    //    - institution_admin for the new ITS (to be approved by System Admin)
    //    - student for ITS Smart Academy (to be approved by Smart Institution Admin)
    const smartId = FIXTURE_INSTITUTIONS[0]!.id;

    const adminReq = await request(server)
      .post('/api/v1/me/membership-requests')
      .set('Cookie', [chiaraCookie])
      .send({
        institutionId: newInstId,
        requestedRoleKey: 'institution_admin',
        localAlias: 'C. Ferrari (Dir.)',
        note: 'Bootstrap admin for ITS Nuove Tecnologie',
      })
      .expect(201);

    const studentReq = await request(server)
      .post('/api/v1/me/membership-requests')
      .set('Cookie', [chiaraCookie])
      .send({
        institutionId: smartId,
        requestedRoleKey: 'student',
        localAlias: 'C. Ferrari',
      })
      .expect(201);

    // Duplicate pending request rejected
    const dupPending = await request(server)
      .post('/api/v1/me/membership-requests')
      .set('Cookie', [chiaraCookie])
      .send({
        institutionId: smartId,
        requestedRoleKey: 'student',
      })
      .expect(409);
    expect(dupPending.body.error.code).toBe('DUPLICATE_PENDING_REQUEST');

    // Before approval, Chiara STILL has zero memberships
    const meBefore = await request(server)
      .get('/api/v1/me')
      .set('Cookie', [chiaraCookie])
      .expect(200);
    expect(meBefore.body.memberships).toEqual([]);

    // 5. Option A separation: System Admin CANNOT approve Chiara's student request
    const platformDeniedStudent = await request(server)
      .post(`/api/v1/platform/membership-requests/${studentReq.body.id}/approve`)
      .set('Cookie', [adminCookie])
      .expect(403);
    expect(platformDeniedStudent.body.error.code).toBe(
      'INSTITUTION_SCOPE_REQUIRED',
    );

    // Platform list shows ONLY institution_admin requests
    const platformReqList = await request(server)
      .get('/api/v1/platform/membership-requests?status=PENDING')
      .set('Cookie', [adminCookie])
      .expect(200);
    expect(platformReqList.body.requests).toHaveLength(1);
    expect(platformReqList.body.requests[0].id).toBe(adminReq.body.id);

    // System Admin approves Chiara's institution_admin request
    await request(server)
      .post(`/api/v1/platform/membership-requests/${adminReq.body.id}/approve`)
      .set('Cookie', [adminCookie])
      .expect(200);

    // Smart Institution Admin approves Chiara's student request
    const smartAdminCookie = await loginAsUser(
      'admin.smart@dev.schoolmanager.local',
    );
    await request(server)
      .post(
        `/api/v1/institutions/${smartId}/membership-requests/${studentReq.body.id}/approve`,
      )
      .set('Cookie', [smartAdminCookie])
      .expect(200);

    // 6. Chiara now holds institution_admin in new ITS and student in ITS Smart Academy
    const meAfter = await request(server)
      .get('/api/v1/me')
      .set('Cookie', [chiaraCookie])
      .expect(200);
    expect(meAfter.body.memberships).toHaveLength(2);
    const byInst = new Map<string, { roles: string[]; localAlias: string | null }>(
      meAfter.body.memberships.map(
        (m: { institution: { id: string }; roles: string[]; localAlias: string | null }) => [
          m.institution.id,
          { roles: m.roles, localAlias: m.localAlias },
        ],
      ),
    );
    expect(byInst.get(newInstId)).toEqual({
      roles: ['institution_admin'],
      localAlias: 'C. Ferrari (Dir.)',
    });
    expect(byInst.get(smartId)).toEqual({
      roles: ['student'],
      localAlias: 'C. Ferrari',
    });

    // Chiara can also submit and cancel a pending request (e.g., teacher in Smart)
    const cancelTarget = await request(server)
      .post('/api/v1/me/membership-requests')
      .set('Cookie', [chiaraCookie])
      .send({
        institutionId: smartId,
        requestedRoleKey: 'teacher',
      })
      .expect(201);

    await request(server)
      .delete(`/api/v1/me/membership-requests/${cancelTarget.body.id}`)
      .set('Cookie', [chiaraCookie])
      .expect(204);

    // 7. Audit logs contain both platform and institution entries
    const auditRes = await request(server)
      .get('/api/v1/platform/audit-logs?limit=50')
      .set('Cookie', [adminCookie])
      .expect(200);
    const actions = auditRes.body.logs.map((l: { action: string }) => l.action);
    expect(actions).toContain('platform.institution.created');
    expect(actions).toContain('membership_request.approved');
  });

  it('enforces cross-institution isolation, anti-enumeration, and password preservation for Institution Admins', async () => {
    const server = app.getHttpServer();
    const smartId = FIXTURE_INSTITUTIONS[0]!.id;
    const turismoId = FIXTURE_INSTITUTIONS[1]!.id;

    const smartAdminCookie = await loginAsUser(
      'admin.smart@dev.schoolmanager.local',
    );
    const turismoAdminCookie = await loginAsUser(
      'admin.turismo@dev.schoolmanager.local',
    );

    // 1. Smart Admin CANNOT call /api/v1/platform/accounts (anti-enumeration + audience separation)
    const platformBlocked = await request(server)
      .get('/api/v1/platform/accounts')
      .set('Cookie', [smartAdminCookie])
      .expect(403);
    expect(platformBlocked.body.error.code).toBe('SESSION_AUDIENCE_MISMATCH');

    // 2. Smart Admin CANNOT access ITS Turismo Marche members
    const crossList = await request(server)
      .get(`/api/v1/institutions/${turismoId}/members`)
      .set('Cookie', [smartAdminCookie])
      .expect(403);
    expect(crossList.body.error.code).toBe('INSTITUTION_ACCESS_DENIED');

    // 3. Smart Admin CANNOT patch a membership belonging to ITS Turismo Marche via Smart route (IDOR)
    const turismoMembers = await request(server)
      .get(`/api/v1/institutions/${turismoId}/members`)
      .set('Cookie', [turismoAdminCookie])
      .expect(200);
    const turismoStudentMembershipId = turismoMembers.body.members.find(
      (m: { account: { email: string } }) =>
        m.account.email === 'student.turismo@dev.schoolmanager.local',
    ).membershipId as string;

    await request(server)
      .patch(`/api/v1/institutions/${smartId}/members/${turismoStudentMembershipId}`)
      .set('Cookie', [smartAdminCookie])
      .send({ localAlias: 'Tampered' })
      .expect(404);

    // 4. Smart Admin associates an existing user from Turismo by exact email:
    //    - Succeeds immediately for pilot
    //    - Response reveals ZERO info about ITS Turismo Marche
    //    - Even if initialPassword is supplied, existing user's password is NOT overwritten!
    const assocRes = await request(server)
      .post(`/api/v1/institutions/${smartId}/members`)
      .set('Cookie', [smartAdminCookie])
      .send({
        email: 'student.turismo@dev.schoolmanager.local',
        roles: ['teacher'],
        localAlias: 'Prof. Verdi',
        initialPassword: 'AttemptedOverwrite999!',
      })
      .expect(201);

    expect(assocRes.body.institutionId).toBe(smartId);
    expect(assocRes.body.roles).toEqual(['teacher']);
    expect(assocRes.body).not.toHaveProperty('memberships');
    expect(assocRes.body.account).not.toHaveProperty('platformRoles');

    // Original password still works, attempted overwrite fails
    await request(server)
      .post('/api/v1/auth/login')
      .send({
        email: 'student.turismo@dev.schoolmanager.local',
        password: 'AttemptedOverwrite999!',
      })
      .expect(401);

    await request(server)
      .post('/api/v1/auth/login')
      .send({
        email: 'student.turismo@dev.schoolmanager.local',
        password: DEFAULT_DEV_FIXTURE_PASSWORD,
      })
      .expect(200);

    // 5. Smart Admin provisions a brand new user by email (requires displayName + initialPassword)
    const missingDetails = await request(server)
      .post(`/api/v1/institutions/${smartId}/members`)
      .set('Cookie', [smartAdminCookie])
      .send({
        email: 'brand.new.teacher@example.org',
        roles: ['teacher'],
      })
      .expect(400);
    expect(missingDetails.body.error.code).toBe(
      'ACCOUNT_PROVISIONING_DETAILS_REQUIRED',
    );

    const provisioned = await request(server)
      .post(`/api/v1/institutions/${smartId}/members`)
      .set('Cookie', [smartAdminCookie])
      .send({
        email: 'brand.new.teacher@example.org',
        roles: ['teacher'],
        displayName: 'Paolo Neri',
        initialPassword: 'TempPassword2026!',
        localAlias: 'Prof. Neri',
      })
      .expect(201);
    expect(provisioned.body.account.email).toBe('brand.new.teacher@example.org');

    const newTeacherLogin = await request(server)
      .post('/api/v1/auth/login')
      .send({
        email: 'brand.new.teacher@example.org',
        password: 'TempPassword2026!',
      })
      .expect(200);
    expect(newTeacherLogin.body.memberships[0].roles).toEqual(['teacher']);
  });

  it('enforces anti-lockout guards for last system_admin and last institution_admin (with platform override)', async () => {
    const server = app.getHttpServer();
    const smartId = FIXTURE_INSTITUTIONS[0]!.id;
    const adminCookie = await loginAsSysAdmin();
    const smartAdminCookie = await loginAsUser(
      'admin.smart@dev.schoolmanager.local',
    );

    // 1. Platform anti-lockout: cannot suspend or demote the ONLY active system_admin
    const accountsRes = await request(server)
      .get('/api/v1/platform/accounts')
      .set('Cookie', [adminCookie])
      .expect(200);
    const sysAdminId = accountsRes.body.accounts.find(
      (a: { email: string }) => a.email === 'sysadmin@dev.schoolmanager.local',
    ).id as string;

    const suspendLastSysAdmin = await request(server)
      .patch(`/api/v1/platform/accounts/${sysAdminId}`)
      .set('Cookie', [adminCookie])
      .send({ status: 'SUSPENDED' })
      .expect(409);
    expect(suspendLastSysAdmin.body.error.code).toBe('LAST_SYSTEM_ADMIN_GUARD');

    const revokeLastSysAdmin = await request(server)
      .delete(`/api/v1/platform/accounts/${sysAdminId}/platform-roles/system_admin`)
      .set('Cookie', [adminCookie])
      .expect(409);
    expect(revokeLastSysAdmin.body.error.code).toBe('LAST_SYSTEM_ADMIN_GUARD');

    // Create a second system_admin -> now revoking the second succeeds cleanly
    const secondSysAdmin = await request(server)
      .post('/api/v1/platform/accounts')
      .set('Cookie', [adminCookie])
      .send({
        email: 'sysadmin2@example.org',
        displayName: 'Second SysAdmin',
        password: 'SecondAdmin2026!',
        grantSystemAdmin: true,
      })
      .expect(201);
    expect(secondSysAdmin.body.platformRoles).toEqual(['system_admin']);

    await request(server)
      .delete(
        `/api/v1/platform/accounts/${secondSysAdmin.body.id}/platform-roles/system_admin`,
      )
      .set('Cookie', [adminCookie])
      .expect(200);

    // 2. Institution anti-lockout: Smart Admin cannot demote or suspend themselves while being the last institution_admin
    const smartMembers = await request(server)
      .get(`/api/v1/institutions/${smartId}/members`)
      .set('Cookie', [smartAdminCookie])
      .expect(200);
    const smartAdminMember = smartMembers.body.members.find(
      (m: { account: { email: string } }) =>
        m.account.email === 'admin.smart@dev.schoolmanager.local',
    );

    const demoteLastInstAdmin = await request(server)
      .patch(
        `/api/v1/institutions/${smartId}/members/${smartAdminMember.membershipId}`,
      )
      .set('Cookie', [smartAdminCookie])
      .send({ roles: ['teacher'] })
      .expect(409);
    expect(demoteLastInstAdmin.body.error.code).toBe(
      'LAST_INSTITUTION_ADMIN_GUARD',
    );

    const suspendLastInstAdmin = await request(server)
      .patch(
        `/api/v1/institutions/${smartId}/members/${smartAdminMember.membershipId}`,
      )
      .set('Cookie', [smartAdminCookie])
      .send({ status: 'SUSPENDED' })
      .expect(409);
    expect(suspendLastInstAdmin.body.error.code).toBe(
      'LAST_INSTITUTION_ADMIN_GUARD',
    );

    // 3. System Admin CAN revoke an institution_admin and appoint a replacement
    await request(server)
      .delete(
        `/api/v1/platform/institutions/${smartId}/admins/${smartAdminMember.account.id}`,
      )
      .set('Cookie', [adminCookie])
      .expect(204);

    const appointed = await request(server)
      .post(`/api/v1/platform/institutions/${smartId}/admins`)
      .set('Cookie', [adminCookie])
      .send({
        email: 'multi.member@dev.schoolmanager.local',
      })
      .expect(201);
    expect(appointed.body.account.email).toBe(
      'multi.member@dev.schoolmanager.local',
    );

    // Platform admin token itself is rejected on institution-scoped routes
    const platformOnInst = await request(server)
      .get(`/api/v1/institutions/${smartId}/members`)
      .set('Cookie', [adminCookie])
      .expect(403);
    expect(platformOnInst.body.error.code).toBe('SESSION_AUDIENCE_MISMATCH');
  });
});
