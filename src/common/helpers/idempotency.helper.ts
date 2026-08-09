import { createHash } from 'crypto';

export const IDEMPOTENCY_SOURCE_SCADA = 'SCADA';

export enum EIdempotencyOperation {
  MATERIAL_CONSUMPTION = 'MATERIAL_CONSUMPTION',
  BATCH_COMPLETION = 'BATCH_COMPLETION',
}

export function hashIdempotencyPayload(payload: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(canonicalize(payload)))
    .digest('hex');
}

function canonicalize(value: unknown): unknown {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (value !== null && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce<Record<string, unknown>>((result, key) => {
        result[key] = canonicalize((value as Record<string, unknown>)[key]);
        return result;
      }, {});
  }

  return value;
}
