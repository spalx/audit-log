import appDataSource from '@/common/db/app-data-source';
import AuditLogEntity from '@/entities/audit-log/audit-log.entity';
import AuditLogTokenEntity from '@/entities/audit-log-token/audit-log-token.entity';
import auditLogService from '@/services/audit-log/audit-log.service';
import { countRows } from '../factories/audit-log.factory';

async function tokensOf(logId: string): Promise<string[]> {
  const rows = await appDataSource.getRepository(AuditLogTokenEntity).find({ where: { logId } });
  return rows.map((row) => row.tokenValue).sort();
}

describe('AuditLogService against the database', () => {
  it('should save a log with every field, meta as JSON, and its tokens as rows', async () => {
    // Act
    await auditLogService.createLog({
      author: { id: 'user-7', name: 'Dana' },
      action: 'customer.update',
      target_id: 'customer-42',
      date: new Date('2026-10-19T10:00:00.000Z'),
      meta: { plan: '200GB', price: 49.9, previous: { plan: '50GB' } },
      tokens: ['dana', '0501234567'],
    });

    // Assert
    const [log] = await appDataSource.getRepository(AuditLogEntity).find();
    expect(log).toMatchObject({
      author: { id: 'user-7', name: 'Dana' },
      action: 'customer.update',
      target_id: 'customer-42',
      meta: { plan: '200GB', price: 49.9, previous: { plan: '50GB' } },
    });
    expect(log.date).toBeInstanceOf(Date);
    const [{ type }] = await appDataSource.query<{ type: string }[]>(
      `SELECT jsonb_typeof(meta) AS type FROM audit_logs WHERE id = $1`,
      [log.id]
    );
    expect(type).toBe('object');
    expect(await tokensOf(log.id)).toEqual(['0501234567', 'dana']);
  });

  it('should save a log without tokens, target or meta', async () => {
    await auditLogService.createLog({ author: { id: 'user-7', name: 'Dana' }, action: 'login' });

    const [log] = await appDataSource.getRepository(AuditLogEntity).find();
    expect(log).toMatchObject({ action: 'login', target_id: null, meta: null });
    expect(log.date).toBeInstanceOf(Date);
    expect(await countRows('audit_logs_tokens')).toBe(0);
  });

  it('should save a token repeated in one log once', async () => {
    await auditLogService.createLog({
      author: { id: 'user-7', name: 'Dana' },
      action: 'customer.update',
      tokens: ['dana', 'dana', '0501234567'],
    });

    const [log] = await appDataSource.getRepository(AuditLogEntity).find();
    expect(await tokensOf(log.id)).toEqual(['0501234567', 'dana']);
  });

  it('should leave no half-saved log when a token cannot be saved', async () => {
    // A token longer than the 255-character column makes the insert fail inside the transaction.
    await expect(
      auditLogService.createLog({
        author: { id: 'user-7', name: 'Dana' },
        action: 'customer.update',
        tokens: ['dana', 'x'.repeat(256)],
      })
    ).rejects.toThrow(/too long/);

    expect(await countRows('audit_logs')).toBe(0);
    expect(await countRows('audit_logs_tokens')).toBe(0);
  });

  describe('isolation', () => {
    it('should see only the logs it saved (first)', async () => {
      await auditLogService.createLog({ author: { id: 'u1', name: 'Dana' }, action: 'first' });

      expect(await countRows('audit_logs')).toBe(1);
    });

    it('should see only the logs it saved (second)', async () => {
      await auditLogService.createLog({ author: { id: 'u1', name: 'Dana' }, action: 'second' });

      const logs = await appDataSource.getRepository(AuditLogEntity).find();
      expect(logs.map((log) => log.action)).toEqual(['second']);
    });
  });
});
