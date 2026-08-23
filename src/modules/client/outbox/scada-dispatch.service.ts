import { Injectable, Logger } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSProduction, NSRecipe } from '~/common/enums';
import { BatchRepo, ProductionOrderRepo } from '~/domains/primary';
import { MockScadaReceiveOrderDto } from '~/modules/publics/mock-scada/dto/mock-scada.dto';
import { MockScadaService } from '~/modules/publics/mock-scada/mock-scada.service';

@Injectable()
export class ScadaDispatchService {
  private readonly logger = new Logger(ScadaDispatchService.name);

  constructor(
    @InjectRepo(ProductionOrderRepo)
    private readonly productionOrderRepo: ProductionOrderRepo,
    @InjectRepo(BatchRepo)
    private readonly batchRepo: BatchRepo,
    private readonly mockScadaService: MockScadaService,
  ) {}

  async dispatchFromPayload(
    payload: Record<string, unknown>,
  ): Promise<void> {
    const dto = this.toMockScadaDto(payload);
    const result = this.mockScadaService.receiveOrder(dto);

    if (!result.accepted) {
      throw new BusinessException(
        `Mock SCADA rejected order ${dto.orderNo}`,
      );
    }

    await this.markOrderDispatched(dto.orderId);

    this.logger.log(
      `[SCADA DISPATCH] orderNo=${dto.orderNo} duplicate=${result.duplicate} dispatch=SENT`,
    );
  }

  private toMockScadaDto(
    payload: Record<string, unknown>,
  ): MockScadaReceiveOrderDto {
    const orderId = payload.orderId;
    const orderNo = payload.orderNo;
    if (typeof orderId !== 'string' || typeof orderNo !== 'string') {
      throw new BusinessException(
        'Invalid ProductionOrderReleased payload: missing orderId/orderNo',
      );
    }

    return {
      eventType: String(payload.eventType ?? 'ProductionOrderReleased'),
      orderId,
      orderNo,
      itemId: String(payload.itemId ?? ''),
      recipeHeaderId: String(payload.recipeHeaderId ?? ''),
      recipeVersionId: String(payload.recipeVersionId ?? ''),
      recipeContentHash: String(payload.recipeContentHash ?? ''),
      recipeCode: String(payload.recipeCode ?? ''),
      recipeVersion: Number(payload.recipeVersion ?? 0),
      plannedQty: Number(payload.plannedQty ?? 0),
      uom: String(payload.uom ?? ''),
      lineCode: (payload.lineCode as string | null | undefined) ?? null,
      siteCode: (payload.siteCode as string | null | undefined) ?? null,
      factoryCode: (payload.factoryCode as string | null | undefined) ?? null,
      workCenterCode:
        (payload.workCenterCode as string | null | undefined) ?? null,
      shiftCode: (payload.shiftCode as string | null | undefined) ?? null,
      finishedLotNumber:
        (payload.finishedLotNumber as string | null | undefined) ?? null,
      batchCount: Number(payload.batchCount ?? 0),
      batchNumbers: Array.isArray(payload.batchNumbers)
        ? payload.batchNumbers.map(String)
        : [],
      batches: Array.isArray(payload.batches)
        ? payload.batches.map((batch) => {
            const value = batch as Record<string, unknown>;
            return {
              batchId: String(value.batchId ?? ''),
              batchNumber: String(value.batchNumber ?? ''),
              plannedQty: Number(value.plannedQty ?? 0),
              plannedStartAt: String(value.plannedStartAt ?? ''),
              plannedEndAt: String(value.plannedEndAt ?? ''),
              shiftCode: String(value.shiftCode ?? ''),
            };
          })
        : undefined,
      operations: Array.isArray(payload.operations)
        ? payload.operations.map((operation) => {
            const value = operation as Record<string, unknown>;
            return {
              sequenceNo: Number(value.sequenceNo ?? 0),
              operationCode: String(value.operationCode ?? ''),
              name: String(value.name ?? ''),
              workCenterId:
                (value.workCenterId as string | null | undefined) ?? null,
              workCenterCode:
                (value.workCenterCode as string | null | undefined) ?? null,
              plannedSetupMinutes: Number(value.plannedSetupMinutes ?? 0),
              plannedRunMinutes: Number(value.plannedRunMinutes ?? 0),
              materials: this.mapMaterials(value.materials),
              resources: this.mapResources(value.resources),
              outputs: this.mapMaterials(value.outputs),
            };
          })
        : [],
      releasedAt: String(payload.releasedAt ?? new Date().toISOString()),
    };
  }

  private mapMaterials(value: unknown) {
    return Array.isArray(value)
      ? value.map((material) => {
          const line = material as Record<string, unknown>;
          return {
            lineNo: Number(line.lineNo ?? 0),
            sourceLineNo:
              line.sourceLineNo === null || line.sourceLineNo === undefined
                ? null
                : Number(line.sourceLineNo),
            itemId: String(line.itemId ?? ''),
            itemCode: String(line.itemCode ?? ''),
            itemName: String(line.itemName ?? ''),
            lineType: String(
              line.lineType ?? NSProduction.ELineType.ING,
            ) as NSProduction.ELineType,
            planQty: Number(line.planQty ?? 0),
            actualQty: Number(line.actualQty ?? 0),
            uom: String(line.uom ?? ''),
            scrapPercent: Number(line.scrapPercent ?? 0),
          };
        })
      : [];
  }

  private mapResources(value: unknown) {
    return Array.isArray(value)
      ? value.map((resource) => {
          const line = resource as Record<string, unknown>;
          return {
            lineNo: Number(line.lineNo ?? 0),
            resourceId: String(line.resourceId ?? ''),
            resourceCode: String(line.resourceCode ?? ''),
            resourceName: String(line.resourceName ?? ''),
            resourceType: String(
              line.resourceType ?? NSRecipe.EResourceType.MACHINE,
            ) as NSRecipe.EResourceType,
            planQty: Number(line.planQty ?? 0),
            actualQty: Number(line.actualQty ?? 0),
            uom: String(line.uom ?? ''),
            plannedSetupMinutes: Number(line.plannedSetupMinutes ?? 0),
            plannedRunMinutes: Number(line.plannedRunMinutes ?? 0),
          };
        })
      : [];
  }

  @DefTransaction()
  private async markOrderDispatched(orderId: string): Promise<void> {
    const order = await this.productionOrderRepo.findForUpdateById(orderId);
    if (!order) {
      throw new BusinessException(
        `Production order "${orderId}" not found for SCADA dispatch`,
      );
    }

    order.scadaDispatchStatus = NSProduction.EDispatchStatus.SENT;
    await this.productionOrderRepo.save(order);

    // PLANNED or READY → DISPATCHED (S15 readiness gate before floor start)
    await this.batchRepo
      .createQueryBuilder()
      .update()
      .set({ status: NSProduction.EBatchStatus.DISPATCHED })
      .where('productionOrderId = :orderId', { orderId })
      .andWhere('status IN (:...statuses)', {
        statuses: [
          NSProduction.EBatchStatus.PLANNED,
          NSProduction.EBatchStatus.READY,
        ],
      })
      .execute();
  }
}
