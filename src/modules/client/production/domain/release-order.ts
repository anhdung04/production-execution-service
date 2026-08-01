import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';

export function assertCanRelease(status: NSProduction.EOrderStatus): void {
  if (status !== NSProduction.EOrderStatus.DRAFT) {
    throw new BusinessException(
      `Production order cannot be released from status "${status}" (expected DRAFT)`,
    );
  }
}

export interface ProductionOrderReleasedPayload {
  eventType: 'ProductionOrderReleased';
  orderId: string;
  orderNo: string;
  itemId: string;
  recipeCode: string;
  recipeVersion: number;
  plannedQty: number;
  uom: string;
  lineCode: string | null;
  finishedLotNumber: string | null;
  batchCount: number;
  batchNumbers: string[];
  releasedAt: string;
}

export function buildProductionOrderReleasedPayload(input: {
  orderId: string;
  orderNo: string;
  itemId: string;
  recipeCode: string;
  recipeVersion: number;
  plannedQty: number;
  uom: string;
  lineCode?: string | null;
  finishedLotNumber?: string | null;
  batchNumbers: string[];
  releasedAt: Date;
}): ProductionOrderReleasedPayload {
  return {
    eventType: 'ProductionOrderReleased',
    orderId: input.orderId,
    orderNo: input.orderNo,
    itemId: input.itemId,
    recipeCode: input.recipeCode,
    recipeVersion: input.recipeVersion,
    plannedQty: input.plannedQty,
    uom: input.uom,
    lineCode: input.lineCode ?? null,
    finishedLotNumber: input.finishedLotNumber ?? null,
    batchCount: input.batchNumbers.length,
    batchNumbers: input.batchNumbers,
    releasedAt: input.releasedAt.toISOString(),
  };
}
