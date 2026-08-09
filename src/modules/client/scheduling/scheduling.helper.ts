import { BusinessException } from '~/@systems/exceptions';

interface LocalDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const parseDate = (value: string): Pick<
  LocalDateTimeParts,
  'year' | 'month' | 'day'
> => {
  const [year, month, day] = value.split('-').map(Number);
  return { year, month, day };
};

const parseTime = (
  value: string,
): Pick<LocalDateTimeParts, 'hour' | 'minute' | 'second'> => {
  const [hour, minute, second = 0] = value.split(':').map(Number);
  return { hour, minute, second };
};

const formatParts = (
  date: Date,
  timezone: string,
): LocalDateTimeParts => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((part) => part.type === type)?.value);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
};

const toUtcScalar = (parts: LocalDateTimeParts): number =>
  Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );

export const zonedDateTimeToUtc = (
  localDate: string,
  localTime: string,
  timezone: string,
): Date => {
  const desired = { ...parseDate(localDate), ...parseTime(localTime) };
  const desiredScalar = toUtcScalar(desired);
  let result = new Date(desiredScalar);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const actual = formatParts(result, timezone);
    const difference = desiredScalar - toUtcScalar(actual);
    if (difference === 0) return result;
    result = new Date(result.getTime() + difference);
  }

  const actual = formatParts(result, timezone);
  if (toUtcScalar(actual) !== desiredScalar) {
    throw new BusinessException(
      `Shift time ${localDate} ${localTime} does not exist in timezone ${timezone}`,
    );
  }
  return result;
};

const addDays = (workingDate: string, days: number): string => {
  const { year, month, day } = parseDate(workingDate);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
};

export interface ShiftWindow {
  start: Date;
  end: Date;
}

export const getShiftWindow = (input: {
  workingDate: string;
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
  timezone: string;
}): ShiftWindow => ({
  start: zonedDateTimeToUtc(
    input.workingDate,
    input.startTime,
    input.timezone,
  ),
  end: zonedDateTimeToUtc(
    input.crossesMidnight ? addDays(input.workingDate, 1) : input.workingDate,
    input.endTime,
    input.timezone,
  ),
});

export const assertIntervalFitsShiftWindow = (
  plannedStartAt: Date,
  plannedEndAt: Date,
  window: ShiftWindow,
): void => {
  if (
    Number.isNaN(plannedStartAt.getTime()) ||
    Number.isNaN(plannedEndAt.getTime()) ||
    plannedStartAt >= plannedEndAt
  ) {
    throw new BusinessException('plannedStartAt must be before plannedEndAt');
  }
  if (plannedStartAt < window.start || plannedEndAt > window.end) {
    throw new BusinessException(
      'Planned interval must fit within the shift calendar window',
    );
  }
};

export const intervalsOverlap = (
  firstStart: Date,
  firstEnd: Date,
  secondStart: Date,
  secondEnd: Date,
): boolean => firstStart < secondEnd && firstEnd > secondStart;
