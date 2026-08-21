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

export interface ReleasedMaterialPayload {
  lineNo: number;
  sourceLineNo: number | null;
  itemId: string;
  itemCode: string;
  itemName: string;
  lineType: NSProduction.ELineType;
  planQty: number;
  actualQty: number;
  uom: string;
  scrapPercent: number;
}

export interface ReleasedResourcePayload {
  lineNo: number;
  resourceId: string;
  resourceCode: string;
  resourceName: string;
  resourceType: string;
  planQty: number;
  actualQty: number;
  uom: string;
  plannedSetupMinutes: number;
  plannedRunMinutes: number;
}

export interface ReleasedOperationPayload {
  sequenceNo: number;
  operationCode: string;
  name: string;
  workCenterId: string | null;
  workCenterCode: string | null;
  plannedSetupMinutes: number;
  plannedRunMinutes: number;
  materials: ReleasedMaterialPayload[];
  resources: ReleasedResourcePayload[];
  outputs: ReleasedMaterialPayload[];
}

export interface ProductionOrderReleasedPayload {
  eventType: 'ProductionOrderReleased';
  orderId: string;
  orderNo: string;
  itemId: string;
  recipeHeaderId: string;
  recipeVersionId: string;
  recipeContentHash: string;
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
  operations: ReleasedOperationPayload[];
  releasedAt: string;
}

export function buildProductionOrderReleasedPayload(input: {
  orderId: string;
  orderNo: string;
  itemId: string;
  recipeHeaderId: string;
  recipeVersionId: string;
  recipeContentHash: string;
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
  operations: Array<{
    id: string;
    sequenceNo: number;
    operationCode: string;
    name: string;
    workCenterId?: string | null;
    workCenterCode?: string | null;
    plannedSetupMinutes: number;
    plannedRunMinutes: number;
  }>;
  materials: Array<
    ReleasedMaterialPayload & { productionOrderOperationId?: string | null }
  >;
  resources: Array<
    ReleasedResourcePayload & { productionOrderOperationId: string }
  >;
  releasedAt: Date;
}): ProductionOrderReleasedPayload {
  return {
    eventType: 'ProductionOrderReleased',
    orderId: input.orderId,
    orderNo: input.orderNo,
    itemId: input.itemId,
    recipeHeaderId: input.recipeHeaderId,
    recipeVersionId: input.recipeVersionId,
    recipeContentHash: input.recipeContentHash,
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
    operations: [...input.operations]
      .sort((a, b) => a.sequenceNo - b.sequenceNo)
      .map((operation) => {
        const operationMaterials = input.materials
          .filter(
            (material) =>
              material.productionOrderOperationId === operation.id,
          )
          .sort((a, b) => a.lineNo - b.lineNo);
        return {
          sequenceNo: operation.sequenceNo,
          operationCode: operation.operationCode,
          name: operation.name,
          workCenterId: operation.workCenterId ?? null,
          workCenterCode: operation.workCenterCode ?? null,
          plannedSetupMinutes: Number(operation.plannedSetupMinutes),
          plannedRunMinutes: Number(operation.plannedRunMinutes),
          materials: operationMaterials
            .filter(
              (material) =>
                material.lineType === NSProduction.ELineType.ING,
            )
            .map(({ productionOrderOperationId: _, ...material }) => material),
          resources: input.resources
            .filter(
              (resource) =>
                resource.productionOrderOperationId === operation.id,
            )
            .sort((a, b) => a.lineNo - b.lineNo)
            .map(({ productionOrderOperationId: _, ...resource }) => resource),
          outputs: operationMaterials
            .filter(
              (material) =>
                material.lineType !== NSProduction.ELineType.ING,
            )
            .map(({ productionOrderOperationId: _, ...material }) => material),
        };
      }),
    releasedAt: input.releasedAt.toISOString(),
  };
}
