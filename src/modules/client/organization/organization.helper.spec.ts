import {
  doesShiftCrossMidnight,
  getShiftDurationMinutes,
} from './organization.helper';

describe('organization shift helpers', () => {
  it('calculates a same-day shift', () => {
    expect(doesShiftCrossMidnight('06:00', '14:00')).toBe(false);
    expect(getShiftDurationMinutes('06:00', '14:00')).toBe(480);
  });

  it('calculates a shift crossing midnight', () => {
    expect(doesShiftCrossMidnight('22:00', '06:00')).toBe(true);
    expect(getShiftDurationMinutes('22:00', '06:00')).toBe(480);
  });

  it('treats equal start and end as a 24-hour shift', () => {
    expect(doesShiftCrossMidnight('00:00', '00:00')).toBe(true);
    expect(getShiftDurationMinutes('00:00', '00:00')).toBe(1440);
  });
});
