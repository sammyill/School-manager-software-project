import { Inject, Module, type OnApplicationBootstrap } from '@nestjs/common';
import type { Pool } from 'pg';
import { RUNTIME_CONFIG, type RuntimeConfig } from '../config/runtime-config';
import {
  IDENTITY_DB,
  IDENTITY_PG_POOL,
  type IdentityDatabase,
} from '../db/database.module';
import { runStartupGuard } from './startup-guard';

@Module({})
export class FixturesModule implements OnApplicationBootstrap {
  constructor(
    @Inject(RUNTIME_CONFIG) private readonly config: RuntimeConfig,
    @Inject(IDENTITY_PG_POOL) private readonly pool: Pool,
    @Inject(IDENTITY_DB) private readonly db: IdentityDatabase,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await runStartupGuard({
      config: this.config,
      pool: this.pool,
      db: this.db,
    });
  }
}
