import AuditLogEntity from './audit-log.entity';

function buildEntity(overrides: Partial<AuditLogEntity> = {}): AuditLogEntity {
  return Object.assign(new AuditLogEntity(), {
    id: 'a1b2c3d4-0000-4000-8000-000000000001',
    author: { id: 'user-7', name: 'Dana' },
    action: 'customer.update',
    target_id: 'customer-42',
    date: new Date('2026-10-19T10:00:00.000Z'),
    meta: { plan: '200GB' },
    created_at: new Date('2026-10-19T10:00:01.000Z'),
    ...overrides,
  });
}

describe('AuditLogEntity - output', () => {
  it('should return the author, action, target, date and meta, and nothing else', () => {
    expect(buildEntity().output()).toEqual({
      author: { id: 'user-7', name: 'Dana' },
      action: 'customer.update',
      target_id: 'customer-42',
      date: new Date('2026-10-19T10:00:00.000Z'),
      meta: { plan: '200GB' },
    });
  });

  it('should return an empty meta for a log saved without one', () => {
    expect(buildEntity({ meta: null }).output().meta).toEqual({});
  });
});
