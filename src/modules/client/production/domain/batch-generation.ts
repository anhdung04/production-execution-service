import { BusinessException } from '~/@systems/exceptions';

export interface PlannedBatchLine {
  batchNumber: string;
  planQty: number;
  sequence: number;
}

export function generateBatches(input: {
  plannedQty: number;
  batchSize: number;
}): PlannedBatchLine[] {
  const { plannedQty, batchSize } = input;

  if (batchSize <= 0) {
    throw new BusinessException('batchSize must be > 0');
  }

  if (plannedQty <= 0) {
    throw new BusinessException('plannedQty must be > 0');
  }

  const batches: PlannedBatchLine[] = [];
  let remaining = plannedQty;
  let sequence = 1;

  while (remaining > 0) {
    const planQty = Math.min(batchSize, remaining);
    batches.push({
      batchNumber: formatBatchNumber(sequence),
      planQty,
      sequence,
    });
    remaining -= planQty;
    sequence += 1;
  }

  return batches;
}

function formatBatchNumber(sequence: number): string {
  return `BATCH-${String(sequence).padStart(3, '0')}`;
}
