import {
  assertIntervalFitsShiftWindow,
  getShiftWindow,
  intervalsOverlap,
} from './scheduling.helper';

describe('scheduling helpers', () => {
  it('builds a timezone-aware normal shift window', () => {
    const window = getShiftWindow({
      workingDate: '2026-01-15',
      startTime: '06:00',
      endTime: '14:00',
      crossesMidnight: false,
      timezone: 'America/New_York',
    });

    expect(window.start.toISOString()).toBe('2026-01-15T11:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-01-15T19:00:00.000Z');
    expect(() =>
      assertIntervalFitsShiftWindow(
        new Date('2026-01-15T12:00:00.000Z'),
        new Date('2026-01-15T18:00:00.000Z'),
        window,
      ),
    ).not.toThrow();
  });

  it('builds a timezone-aware cross-midnight shift window', () => {
    const window = getShiftWindow({
      workingDate: '2026-08-10',
      startTime: '22:00',
      endTime: '06:00',
      crossesMidnight: true,
      timezone: 'Asia/Ho_Chi_Minh',
    });

    expect(window.start.toISOString()).toBe('2026-08-10T15:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-08-10T23:00:00.000Z');
    expect(() =>
      assertIntervalFitsShiftWindow(
        new Date('2026-08-10T16:00:00.000Z'),
        new Date('2026-08-10T22:00:00.000Z'),
        window,
      ),
    ).not.toThrow();
  });

  it('allows touching interval boundaries without overlap', () => {
    const firstStart = new Date('2026-08-10T01:00:00.000Z');
    const firstEnd = new Date('2026-08-10T02:00:00.000Z');

    expect(
      intervalsOverlap(
        firstStart,
        firstEnd,
        new Date('2026-08-10T02:00:00.000Z'),
        new Date('2026-08-10T03:00:00.000Z'),
      ),
    ).toBe(false);
    expect(
      intervalsOverlap(
        firstStart,
        firstEnd,
        new Date('2026-08-10T01:59:00.000Z'),
        new Date('2026-08-10T03:00:00.000Z'),
      ),
    ).toBe(true);
  });
});
