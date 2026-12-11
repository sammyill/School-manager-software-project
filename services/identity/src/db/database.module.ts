import {
  Global,
  Inject,
  Module,
  type OnModuleDestroy,
} from '@nestjs/common';
import type { Pool } from 'pg';
import { RUNTIME_CONFIG, type RuntimeConfig } from '../config/runtime-config';
import { createDatabaseClient, type IdentityDatabase } from './connection';

export type { IdentityDatabase };
export const IDENTITY_DB = Symbol('IDENTITY_DB');
export const IDENTITY_PG_POOL = Symbol('IDENTITY_PG_POOL');

@Global()
@Module({
  providers: [
    {
      provide: IDENTITY_PG_POOL,
      inject: [RUNTIME_CONFIG],
      useFactory: (config: RuntimeConfig): Pool => {
        const { pool } = createDatabaseClient(config.databaseUrl);
        return pool;
      },
    },
    {
      provide: IDENTITY_DB,
      inject: [IDENTITY_PG_POOL],
      useFactory: (pool: Pool): IdentityDatabase => {
        // Reuse the injected pool so shutdown closes it cleanly.
        const { drizzle } = require('drizzle-orm/node-postgres') as typeof import('drizzle-orm/node-postgres');
        const { identitySchema } = require('./schema') as typeof import('./schema');
        return drizzle(pool, { schema: identitySchema });
      },
    },
  ],
  exports: [IDENTITY_DB, IDENTITY_PG_POOL],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(
    @Inject(IDENTITY_PG_POOL) private readonly pool: Pool,
  ) {}

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
