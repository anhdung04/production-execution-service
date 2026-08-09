import {
  calculateNextAttemptAt,
  calculateOutboxBackoffMs,
  normalizeOutboxError,
} from './outbox-retry';

describe('outbox retry policy', () => {
  it('uses exponential backoff capped by the maximum delay', () => {
    expect(calculateOutboxBackoffMs(1, 5000, 60000)).toBe(5000);
    expect(calculateOutboxBackoffMs(2, 5000, 60000)).toBe(10000);
    expect(calculateOutboxBackoffMs(10, 5000, 60000)).toBe(60000);
  });

  it('calculates the next attempt from a supplied clock', () => {
    const now = new Date('2026-08-09T00:00:00.000Z');

    expect(calculateNextAttemptAt(3, 1000, 10000, now).toISOString()).toBe(
      '2026-08-09T00:00:04.000Z',
    );
  });

  it('limits stored error text', () => {
    expect(normalizeOutboxError(new Error('x'.repeat(5000)))).toHaveLength(
      4000,
    );
  });
});
