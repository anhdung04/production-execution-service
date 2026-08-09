import { Injectable, Logger } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';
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
      releasedAt: String(payload.releasedAt ?? new Date().toISOString()),
    };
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

    await this.batchRepo.update(
      {
        productionOrderId: orderId,
        status: NSProduction.EBatchStatus.PLANNED,
      },
      { status: NSProduction.EBatchStatus.DISPATCHED },
    );
  }
}
