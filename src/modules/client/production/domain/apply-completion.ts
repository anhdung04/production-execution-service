import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';

export function assertOrderCanComplete(
  status: NSProduction.EOrderStatus,
): void {
  if (status !== NSProduction.EOrderStatus.IN_PROGRESS) {
    throw new BusinessException(
      `Production order cannot accept batch completion from status "${status}" (expected IN_PROGRESS)`,
    );
  }
}

export function assertBatchCanComplete(
  status: NSProduction.EBatchStatus,
): void {
  if (status === NSProduction.EBatchStatus.COMPLETED) {
    throw new BusinessException(
      'Batch is already COMPLETED (one completion per batch)',
    );
  }
  if (status !== NSProduction.EBatchStatus.RUNNING) {
    throw new BusinessException(
      `Batch cannot be completed from status "${status}" (expected RUNNING)`,
    );
  }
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

export function shouldCompleteOrder(
  batches: Array<{ status: NSProduction.EBatchStatus }>,
): boolean {
  if (batches.length === 0) {
    return false;
  }
  return batches.every(
    (b) => b.status === NSProduction.EBatchStatus.COMPLETED,
  );
}
