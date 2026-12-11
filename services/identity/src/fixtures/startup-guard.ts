import type { Pool } from 'pg';
import {
  isFixtureAllowedEnvironment,
  type RuntimeConfig,
} from '../config/runtime-config';
import type { IdentityDatabase } from '../db/connection';
import { FIXTURE_UUID_PREFIX } from './fixture-definitions';
import { seedDevelopmentFixtures } from './fixture-seeder';

export interface FixtureEvidenceReport {
  detected: boolean;
  reasons: string[];
}

const FIXTURE_MARKED_TABLES = [
  'accounts',
  'institutions',
  'memberships',
  'platform_role_assignments',
  'institution_role_assignments',
] as const;

export async function detectFixtureEvidence(
  pool: Pool,
): Promise<FixtureEvidenceReport> {
  const reasons: string[] = [];

  const batchResult = await pool.query<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM "fixture_batches"',
  );
  const batchCount = Number.parseInt(batchResult.rows[0]?.count ?? '0', 10);
  if (batchCount > 0) {
    reasons.push(`fixture_batches contains ${batchCount} record(s)`);
  }

  const prefixPattern = `${FIXTURE_UUID_PREFIX}%`;

  for (const table of FIXTURE_MARKED_TABLES) {
    const result = await pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM "${table}"
       WHERE "is_dev_fixture" = true
          OR "fixture_batch_id" IS NOT NULL
          OR LOWER("id"::text) LIKE $1`,
      [prefixPattern],
    );
    const count = Number.parseInt(result.rows[0]?.count ?? '0', 10);
    if (count > 0) {
      reasons.push(`${table} contains ${count} fixture-marked or reserved-ID record(s)`);
    }
  }

  return {
    detected: reasons.length > 0,
    reasons,
  };
}

export async function runStartupGuard(params: {
  config: RuntimeConfig;
  pool: Pool;
  db: IdentityDatabase;
}): Promise<void> {
  const { config, pool, db } = params;
  const fixturesAllowed = isFixtureAllowedEnvironment(config.appEnv);

  if (!fixturesAllowed && config.enableDevFixtures) {
    throw new Error(
      `Startup aborted: ENABLE_DEV_FIXTURES=true is forbidden when APP_ENV=${config.appEnv}.`,
    );
  }

  // Always verify database connectivity before accepting traffic.
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    throw new Error(
      `Startup aborted: unable to verify identity database connectivity (${error instanceof Error ? error.message : String(error)}).`,
    );
  }

  if (!fixturesAllowed) {
    let report: FixtureEvidenceReport;
    try {
      report = await detectFixtureEvidence(pool);
    } catch (error) {
      throw new Error(
        `Startup aborted: unable to complete fixture verification against database (${error instanceof Error ? error.message : String(error)}).`,
      );
    }

    if (report.detected) {
      throw new Error(
        `Startup aborted: development fixture data detected in APP_ENV=${config.appEnv}: ${report.reasons.join('; ')}.`,
      );
    }
    return;
  }

  if (config.appEnv === 'development' && config.enableDevFixtures) {
    await seedDevelopmentFixtures(db, config);
  }
}
