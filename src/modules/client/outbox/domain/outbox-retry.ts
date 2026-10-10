const MAX_ERROR_LENGTH = 4000;

export function calculateOutboxBackoffMs(
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number,
): number {
  const safeAttempt = Number.isFinite(attempt) ? Math.max(1, attempt) : 1;
  const safeBase =
    Number.isFinite(baseDelayMs) && baseDelayMs > 0 ? baseDelayMs : 5000;
  const safeMax =
    Number.isFinite(maxDelayMs) && maxDelayMs > 0 ? maxDelayMs : 900000;
  const delay = safeBase * 2 ** (safeAttempt - 1);
  return Math.min(delay, safeMax);
}

export function calculateNextAttemptAt(
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number,
  now = new Date(),
): Date {
  const baseTime =
    now instanceof Date && !Number.isNaN(now.getTime())
      ? now.getTime()
      : Date.now();
  return new Date(
    baseTime + calculateOutboxBackoffMs(attempt, baseDelayMs, maxDelayMs),
  );
}

export function normalizeOutboxError(error: unknown): string {
  if (!error) return 'Unknown error';
  if (typeof error === 'string') return error.slice(0, MAX_ERROR_LENGTH);
  if (
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message.slice(0, MAX_ERROR_LENGTH);
  }
  if (error instanceof Error && error.message) {
    return error.message.slice(0, MAX_ERROR_LENGTH);
  }
  return String(error).slice(0, MAX_ERROR_LENGTH);
}

