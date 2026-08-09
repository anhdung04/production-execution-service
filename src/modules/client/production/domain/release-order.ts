import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';

export function assertCanRelease(status: NSProduction.EOrderStatus): void {
  if (status !== NSProduction.EOrderStatus.DRAFT) {
    throw new BusinessException(
      `Production order cannot be released from status "${status}" (expected DRAFT)`,
    );
  }
}

export interface AssignedProductionOrder {
  siteId?: string | null;
  siteCode?: string | null;
  factoryId?: string | null;
  factoryCode?: string | null;
  productionLineId?: string | null;
  lineCode?: string | null;
  workCenterId?: string | null;
  workCenterCode?: string | null;
  shiftId?: string | null;
  shiftCode?: string | null;
}

export function assertProductionOrderAssigned(
  order: AssignedProductionOrder,
): void {
  if (
    !order.siteId ||
    !order.siteCode ||
    !order.factoryId ||
    !order.factoryCode ||
    !order.productionLineId ||
    !order.lineCode ||
    !order.workCenterId ||
    !order.workCenterCode ||
    !order.shiftId ||
    !order.shiftCode
  ) {
    throw new BusinessException(
      'Production order requires a complete organization assignment',
    );
  }
}

export function assertReleasePrerequisites(
  order: AssignedProductionOrder,
  batches: Array<{ id: string }>,
  schedules: Array<{
    batchId: string;
    status: NSProduction.EScheduleStatus;
  }>,
): void {
  assertProductionOrderAssigned(order);
  for (const batch of batches) {
    const confirmed = schedules.filter(
      (schedule) =>
        schedule.batchId === batch.id &&
        schedule.status === NSProduction.EScheduleStatus.CONFIRMED,
    );
    if (confirmed.length !== 1) {
      throw new BusinessException(
        `Batch "${batch.id}" requires exactly one CONFIRMED schedule`,
      );
    }
  }
  if (schedules.length !== batches.length) {
    throw new BusinessException(
      'Production order contains schedules that do not match its batches',
    );
  }
}

export interface ReleasedBatchPayload {
  batchId: string;
  batchNumber: string;
  plannedQty: number;
  plannedStartAt: string;
  plannedEndAt: string;
  shiftCode: string;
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
  siteCode: string | null;
  factoryCode: string | null;
  workCenterCode: string | null;
  shiftCode: string | null;
  finishedLotNumber: string | null;
  batchCount: number;
  batchNumbers: string[];
  batches: ReleasedBatchPayload[];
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
  siteCode?: string | null;
  factoryCode?: string | null;
  workCenterCode?: string | null;
  shiftCode?: string | null;
  finishedLotNumber?: string | null;
  batchNumbers: string[];
  batches: ReleasedBatchPayload[];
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
    siteCode: input.siteCode ?? null,
    factoryCode: input.factoryCode ?? null,
    workCenterCode: input.workCenterCode ?? null,
    shiftCode: input.shiftCode ?? null,
    finishedLotNumber: input.finishedLotNumber ?? null,
    batchCount: input.batchNumbers.length,
    batchNumbers: input.batchNumbers,
    batches: input.batches,
    releasedAt: input.releasedAt.toISOString(),
  };
}
