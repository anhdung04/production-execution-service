import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';

const CONSUMABLE_ORDER_STATUSES: NSProduction.EOrderStatus[] = [
  NSProduction.EOrderStatus.RELEASED,
  NSProduction.EOrderStatus.IN_PROGRESS,
];

const CONSUMABLE_BATCH_STATUSES: NSProduction.EBatchStatus[] = [
  NSProduction.EBatchStatus.DISPATCHED,
  NSProduction.EBatchStatus.RUNNING,
];

export function assertOrderCanConsume(
  status: NSProduction.EOrderStatus,
): void {
  if (!CONSUMABLE_ORDER_STATUSES.includes(status)) {
    throw new BusinessException(
      `Production order cannot accept consumption from status "${status}" (expected RELEASED or IN_PROGRESS)`,
    );
  }
}

export function assertBatchCanConsume(
  status: NSProduction.EBatchStatus,
): void {
  if (!CONSUMABLE_BATCH_STATUSES.includes(status)) {
    throw new BusinessException(
      `Batch cannot accept consumption from status "${status}" (expected DISPATCHED or RUNNING)`,
    );
  }
}

export interface ConsumableMaterialLine {
  id: string;
  itemId: string;
  itemCode: string;
  lineType: NSProduction.ELineType;
  planQty: number;
  actualQty: number;
  uom: string;
}

export function resolveConsumableMaterial(
  materials: ConsumableMaterialLine[],
  itemCode: string,
  uom: string,
): ConsumableMaterialLine {
  const material = materials.find(
    (m) =>
      m.itemCode === itemCode &&
      m.lineType === NSProduction.ELineType.ING,
  );
  if (!material) {
    throw new BusinessException(
      `Item "${itemCode}" is not an ingredient on this production order`,
    );
  }
  if (material.uom !== uom) {
    throw new BusinessException(
      `UoM mismatch for "${itemCode}": expected "${material.uom}", got "${uom}"`,
    );
  }
  return material;
}

export function addActualQty(
  currentActualQty: number,
  consumeQty: number,
): number {
  if (consumeQty <= 0) {
    throw new BusinessException('Consumption qty must be > 0');
  }
  return Number(currentActualQty) + Number(consumeQty);
}

export function assertUniqueItemCodes(itemCodes: string[]): void {
  const seen = new Set<string>();
  for (const code of itemCodes) {
    if (seen.has(code)) {
      throw new BusinessException(
        `Duplicate itemCode "${code}" in consumption payload`,
      );
    }
    seen.add(code);
  }
}

export function nextOrderStatusAfterConsume(
  status: NSProduction.EOrderStatus,
): NSProduction.EOrderStatus {
  if (status === NSProduction.EOrderStatus.RELEASED) {
    return NSProduction.EOrderStatus.IN_PROGRESS;
  }
  return status;
}

export function nextBatchStatusAfterConsume(
  status: NSProduction.EBatchStatus,
): NSProduction.EBatchStatus {
  if (status === NSProduction.EBatchStatus.DISPATCHED) {
    return NSProduction.EBatchStatus.RUNNING;
  }
  return status;
}
