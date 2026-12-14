import { Inject, Injectable } from '@nestjs/common';
import { IDENTITY_DB, type IdentityDatabase } from '../db/database.module';
import { auditLogs, type AuditScope } from '../db/schema';

export type AuditExecutor = Pick<IdentityDatabase, 'insert'>;

export interface RecordAuditParams {
  actorAccountId: string | null;
  scope: AuditScope;
  institutionId?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(@Inject(IDENTITY_DB) private readonly db: IdentityDatabase) {}

  async record(
    params: RecordAuditParams,
    executor: AuditExecutor = this.db,
  ): Promise<void> {
    await executor.insert(auditLogs).values({
      actorAccountId: params.actorAccountId,
      scope: params.scope,
      institutionId: params.institutionId ?? null,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      metadata: params.metadata ?? {},
    });
  }
}
