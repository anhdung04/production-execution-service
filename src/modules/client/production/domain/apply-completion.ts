import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';

const TERMINAL_BATCH_STATUSES: NSProduction.EBatchStatus[] = [
  NSProduction.EBatchStatus.COMPLETED,
  NSProduction.EBatchStatus.CLOSED,
];

export function assertOrderCanComplete(
  status: NSProduction.EOrderStatus,
): void {
  if (status !== NSProduction.EOrderStatus.IN_PROGRESS) {
    throw new BusinessException(
      `Production order cannot accept batch completion from status "${status}" (expected IN_PROGRESS)`,
    );
  }
}

/** Output (partial or final) is only accepted while the batch is RUNNING. */
export function assertBatchCanAcceptOutput(
  status: NSProduction.EBatchStatus,
): void {
  if (status !== NSProduction.EBatchStatus.RUNNING) {
    throw new BusinessException(
      `Batch cannot accept output from status "${status}" (expected RUNNING)`,
    );
  }
}

/** Final completion also requires RUNNING (then transitions to COMPLETED). */
export function assertBatchCanFinalComplete(
  status: NSProduction.EBatchStatus,
): void {
  assertBatchCanAcceptOutput(status);
}

/**
 * @deprecated Prefer assertBatchCanAcceptOutput / assertBatchCanFinalComplete.
 * Kept for callers that still expect the "already COMPLETED" message.
 */
export function assertBatchCanComplete(
  status: NSProduction.EBatchStatus,
): void {
  if (status === NSProduction.EBatchStatus.COMPLETED) {
    throw new BusinessException(
      'Batch is already COMPLETED (one completion per batch)',
    );
  }
  if (
    status === NSProduction.EBatchStatus.CLOSED ||
    status === NSProduction.EBatchStatus.PAUSED ||
    status === NSProduction.EBatchStatus.HOLD
  ) {
    throw new BusinessException(
      `Batch cannot be completed from status "${status}" (expected RUNNING)`,
    );
  }
  assertBatchCanAcceptOutput(status);
}

export interface CompletableProductLine {
  id: string;
  itemId: string;
  itemCode: string;
  lineType: NSProduction.ELineType;
  planQty: number;
  actualQty: number;
  uom: string;
}

export function resolveProductMaterial(
  materials: CompletableProductLine[],
  uom: string,
): CompletableProductLine {
  const product = materials.find(
    (m) => m.lineType === NSProduction.ELineType.PRO,
  );
  if (!product) {
    throw new BusinessException(
      'Production order has no PRO (finished good) material line',
    );
  }
  if (product.uom !== uom) {
    throw new BusinessException(
      `UoM mismatch for finished good "${product.itemCode}": expected "${product.uom}", got "${uom}"`,
    );
  }
  return product;
}

export function addActualQty(
  currentActualQty: number,
  outputQty: number,
): number {
  if (outputQty <= 0) {
    throw new BusinessException('Completion qty must be > 0');
  }
  return Number(currentActualQty) + Number(outputQty);
}

export function addRejectQty(
  currentRejectQty: number,
  rejectQty: number,
): number {
  if (rejectQty < 0) {
    throw new BusinessException('Reject qty must be >= 0');
  }
  return Number(currentRejectQty) + Number(rejectQty);
}

export function addScrapQty(
  currentScrapQty: number,
  scrapQty: number,
): number {
  if (scrapQty < 0) {
    throw new BusinessException('Scrap qty must be >= 0');
  }
  return Number(currentScrapQty) + Number(scrapQty);
}

export function reportedOutputQty(
  goodQty: number,
  rejectQty: number,
  scrapQty: number,
): number {
  return Number(goodQty) + Number(rejectQty) + Number(scrapQty);
}

/** Order is complete when every batch is COMPLETED or CLOSED. */
export function shouldCompleteOrder(
  batches: Array<{ status: NSProduction.EBatchStatus }>,
): boolean {
  if (batches.length === 0) {
    return false;
  }
  return batches.every((b) => TERMINAL_BATCH_STATUSES.includes(b.status));
}

export function isFinalCompletion(isFinal?: boolean): boolean {
  return isFinal !== false;
}
