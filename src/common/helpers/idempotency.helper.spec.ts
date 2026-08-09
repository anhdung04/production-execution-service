import { hashIdempotencyPayload } from './idempotency.helper';

describe('hashIdempotencyPayload', () => {
  it('is stable when object keys have different insertion order', () => {
    const first = hashIdempotencyPayload({
      orderNo: 'PO-001',
      batch: { number: 'BATCH-001', qty: 10 },
    });
    const second = hashIdempotencyPayload({
      batch: { qty: 10, number: 'BATCH-001' },
      orderNo: 'PO-001',
    });

    expect(first).toBe(second);
  });

  it('changes when a business value changes', () => {
    const first = hashIdempotencyPayload({ orderNo: 'PO-001', qty: 10 });
    const second = hashIdempotencyPayload({ orderNo: 'PO-001', qty: 20 });

    expect(first).not.toBe(second);
  });

  it('normalizes Date values to ISO strings', () => {
    const date = new Date('2026-08-09T00:00:00.000Z');

    expect(hashIdempotencyPayload({ occurredAt: date })).toBe(
      hashIdempotencyPayload({ occurredAt: date.toISOString() }),
    );
  });
});
