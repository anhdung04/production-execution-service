const MAX_ERROR_LENGTH = 4000;

export function calculateOutboxBackoffMs(
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number,
): number {
  const safeAttempt = Math.max(1, attempt);
  const delay = baseDelayMs * 2 ** (safeAttempt - 1);
  return Math.min(delay, maxDelayMs);
}

export function calculateNextAttemptAt(
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number,
  now = new Date(),
): Date {
  return new Date(
    now.getTime() +
      calculateOutboxBackoffMs(attempt, baseDelayMs, maxDelayMs),
  );
}

export function normalizeOutboxError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, MAX_ERROR_LENGTH);
}
