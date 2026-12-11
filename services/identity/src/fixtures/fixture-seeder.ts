import { hashPassword } from '../auth/password';
import {
  isFixtureAllowedEnvironment,
  type RuntimeConfig,
} from '../config/runtime-config';
import type { IdentityDatabase } from '../db/connection';
import {
  accounts,
  fixtureBatches,
  institutionRoleAssignments,
  institutions,
  memberships,
  platformRoleAssignments,
} from '../db/schema';
import {
  FIXTURE_ACCOUNTS,
  FIXTURE_BATCH_ID,
  FIXTURE_BATCH_VERSION,
  FIXTURE_INSTITUTIONS,
} from './fixture-definitions';

export async function seedDevelopmentFixtures(
  db: IdentityDatabase,
  config: RuntimeConfig,
): Promise<void> {
  if (!isFixtureAllowedEnvironment(config.appEnv) || !config.enableDevFixtures) {
    throw new Error(
      `Refusing to seed development fixtures when APP_ENV=${config.appEnv} and ENABLE_DEV_FIXTURES=${String(config.enableDevFixtures)}.`,
    );
  }

  if (!config.devFixturePassword) {
    throw new Error(
      'DEV_FIXTURE_PASSWORD is required when ENABLE_DEV_FIXTURES=true.',
    );
  }

  const passwordHash = await hashPassword(config.devFixturePassword);

  await db.transaction(async (tx) => {
    await tx
      .insert(fixtureBatches)
      .values({
        batchId: FIXTURE_BATCH_ID,
        version: FIXTURE_BATCH_VERSION,
      })
      .onConflictDoNothing();

    for (const institution of FIXTURE_INSTITUTIONS) {
      await tx
        .insert(institutions)
        .values({
          id: institution.id,
          slug: institution.slug,
          name: institution.name,
          status: 'ACTIVE',
          isDevFixture: true,
          fixtureBatchId: FIXTURE_BATCH_ID,
        })
        .onConflictDoNothing();
    }

    for (const account of FIXTURE_ACCOUNTS) {
      const emailNormalized = account.email.trim().toLowerCase();

      await tx
        .insert(accounts)
        .values({
          id: account.id,
          email: account.email,
          emailNormalized,
          displayName: account.displayName,
          passwordHash,
          status: 'ACTIVE',
          isDevFixture: true,
          fixtureBatchId: FIXTURE_BATCH_ID,
        })
        .onConflictDoNothing();

      for (const platformAssignment of account.platformRoleAssignmentIds) {
        await tx
          .insert(platformRoleAssignments)
          .values({
            id: platformAssignment.assignmentId,
            accountId: account.id,
            roleKey: platformAssignment.roleKey,
            isDevFixture: true,
            fixtureBatchId: FIXTURE_BATCH_ID,
          })
          .onConflictDoNothing();
      }

      for (const membership of account.memberships) {
        await tx
          .insert(memberships)
          .values({
            id: membership.id,
            accountId: account.id,
            institutionId: membership.institutionId,
            localAlias: membership.localAlias,
            status: 'ACTIVE',
            isDevFixture: true,
            fixtureBatchId: FIXTURE_BATCH_ID,
          })
          .onConflictDoNothing();

        for (const role of membership.roles) {
          await tx
            .insert(institutionRoleAssignments)
            .values({
              id: role.assignmentId,
              membershipId: membership.id,
              roleKey: role.roleKey,
              isDevFixture: true,
              fixtureBatchId: FIXTURE_BATCH_ID,
            })
            .onConflictDoNothing();
        }
      }
    }
  });
}
