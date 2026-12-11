import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { identitySchema } from './schema';

export type IdentityDatabase = NodePgDatabase<typeof identitySchema>;

export interface DatabaseClient {
  pool: Pool;
  db: IdentityDatabase;
}

export function createDatabaseClient(databaseUrl: string): DatabaseClient {
  const pool = new Pool({
    connectionString: databaseUrl,
  });

  const db = drizzle(pool, { schema: identitySchema });

  return { pool, db };
}
