import 'dotenv/config';
import { parseRuntimeConfig } from '../config/runtime-config';
import { createDatabaseClient } from '../db/connection';
import { seedDevelopmentFixtures } from './fixture-seeder';

async function main(): Promise<void> {
  const config = parseRuntimeConfig(process.env);
  const { pool, db } = createDatabaseClient(config.databaseUrl);
  try {
    await seedDevelopmentFixtures(db, config);
    console.log('Development fixtures seeded idempotently.');
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error('Failed to seed development fixtures:', error);
  process.exit(1);
});
