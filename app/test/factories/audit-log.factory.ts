import appDataSource from '@/common/db/app-data-source';
import AuditLogEntity from '@/entities/audit-log/audit-log.entity';
import AuditLogTokenEntity from '@/entities/audit-log-token/audit-log-token.entity';

export interface AuditLogData {
  author?: { id: string; name: string };
  action?: string;
  target_id?: string;
  date?: Date;
  meta?: Record<string, unknown> | null;
  // Stored as given. api-gateway sends tokens already lowercased and trimmed.
  tokens?: string[];
}

// Logs are saved directly rather than through the service, so each test can set every field and date.
export async function createAuditLog(data: AuditLogData = {}): Promise<AuditLogEntity> {
  const log = await appDataSource.getRepository(AuditLogEntity).save(
    Object.assign(new AuditLogEntity(), {
      author: { id: 'user-7', name: 'Dana' },
      action: 'customer.update',
      date: new Date('2026-10-18T08:00:00.000Z'),
      meta: null,
      ...data,
    })
  );

  if (data.tokens?.length) {
    await appDataSource
      .getRepository(AuditLogTokenEntity)
      .insert(data.tokens.map((tokenValue) => ({ logId: log.id, tokenValue })));
  }

  return log;
}

export async function countRows(table: 'audit_logs' | 'audit_logs_tokens'): Promise<number> {
  const [row] = await appDataSource.query<{ count: string }[]>(`SELECT COUNT(*) AS count FROM ${table}`);
  return Number(row.count);
}
