const WORKING_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const toMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export const doesShiftCrossMidnight = (
  startTime: string,
  endTime: string,
): boolean => toMinutes(endTime) <= toMinutes(startTime);

export const getShiftDurationMinutes = (
  startTime: string,
  endTime: string,
): number => {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  return end > start ? end - start : 24 * 60 - start + end;
};

export const isValidIanaTimeZone = (timezone: string): boolean => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format();
    return true;
  } catch {
    return false;
  }
};

export const isValidWorkingDate = (value: string): boolean => {
  if (!WORKING_DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

export const isUniqueConstraintViolation = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'driverError' in error &&
  typeof error.driverError === 'object' &&
  error.driverError !== null &&
  'code' in error.driverError &&
  error.driverError.code === '23505';
