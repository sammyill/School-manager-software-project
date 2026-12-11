import path from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createDatabaseClient, type IdentityDatabase } from './connection';

export function resolveMigrationsFolder(): string {
  // Works from both src/db (tsx/jest) and dist/db (compiled JS)
  return path.resolve(__dirname, '../../drizzle');
}

export async function runMigrations(db: IdentityDatabase): Promise<void> {
  await migrate(db, {
    migrationsFolder: resolveMigrationsFolder(),
  });
}

export async function runMigrationsForUrl(databaseUrl: string): Promise<void> {
  const { pool, db } = createDatabaseClient(databaseUrl);
  try {
    await runMigrations(db);
  } finally {
    await pool.end();
  }
}
