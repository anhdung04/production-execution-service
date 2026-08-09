import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSAudit, NSProduction } from '~/common/enums';
import {
  EIdempotencyOperation,
  hashIdempotencyPayload,
  IDEMPOTENCY_SOURCE_SCADA,
} from '~/common/helpers';
import {
  AuditEventRepo,
  BatchRepo,
  IdempotencyRequestRepo,
  MaterialTransactionRepo,
  OrderMaterialRepo,
  ProductionOrderRepo,
  ProductionScheduleRepo,
} from '~/domains/primary';
import {
  addActualQty,
  assertBatchCanComplete,
  assertOrderCanComplete,
  resolveProductMaterial,
  shouldCompleteOrder,
} from '~/modules/client/production/domain/apply-completion';
import {
  AcceptBatchCompletionDto,
  AcceptBatchCompletionResponseDto,
} from './dto/batch-completion.dto';

@Injectable()
export class BatchCompletionService {
  constructor(
    @InjectRepo(ProductionOrderRepo)
    private readonly productionOrderRepo: ProductionOrderRepo,
    @InjectRepo(BatchRepo)
    private readonly batchRepo: BatchRepo,
    @InjectRepo(OrderMaterialRepo)
    private readonly orderMaterialRepo: OrderMaterialRepo,
    @InjectRepo(MaterialTransactionRepo)
    private readonly materialTransactionRepo: MaterialTransactionRepo,
    @InjectRepo(IdempotencyRequestRepo)
    private readonly idempotencyRequestRepo: IdempotencyRequestRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
    @InjectRepo(ProductionScheduleRepo)
    private readonly productionScheduleRepo: ProductionScheduleRepo,
  ) {}

  @DefTransaction()
  async accept(
    dto: AcceptBatchCompletionDto,
  ): Promise<AcceptBatchCompletionResponseDto> {
    const reservation =
      await this.idempotencyRequestRepo.reserve<AcceptBatchCompletionResponseDto>(
        {
          sourceSystem: IDEMPOTENCY_SOURCE_SCADA,
          operation: EIdempotencyOperation.BATCH_COMPLETION,
          externalId: dto.externalId,
          requestHash: this.hashRequest(dto),
        },
      );
    if ('response' in reservation) {
      return { ...reservation.response, duplicate: true };
    }

    const order = await this.productionOrderRepo.findForUpdateByOrderNo(
      dto.orderNo,
    );
    if (!order) {
      throw new BusinessException(
        `Production order "${dto.orderNo}" not found`,
      );
    }
    assertOrderCanComplete(order.status);

    const batch = await this.batchRepo.findForUpdate(
      order.id!,
      dto.batchNumber,
    );
    if (!batch) {
      throw new BusinessException(
        `Batch "${dto.batchNumber}" not found on order "${dto.orderNo}"`,
      );
    }
    assertBatchCanComplete(batch.status);

    const materials = await this.orderMaterialRepo.findForUpdateByOrder(
      order.id!,
    );
    const product = resolveProductMaterial(
      materials.map((m) => ({
        id: m.id!,
        itemId: m.itemId,
        itemCode: m.itemCode,
        lineType: m.lineType,
        planQty: Number(m.planQty),
        actualQty: Number(m.actualQty),
        uom: m.uom,
      })),
      dto.uom,
    );

    const completedAt = new Date(dto.completedAt);
    addActualQty(product.actualQty, dto.qty);
    addActualQty(Number(batch.actualQty), dto.qty);

    const txn = await this.materialTransactionRepo.save({
      productionOrderId: order.id!,
      batchId: batch.id!,
      orderMaterialId: product.id,
      itemId: product.itemId,
      itemCode: product.itemCode,
      transactionType: NSProduction.ETransactionType.WIP_COMPLETION,
      qty: dto.qty,
      uom: dto.uom,
      lotNumber: dto.lotNumber ?? null,
      externalId: dto.externalId,
      consumedAt: completedAt,
      operatorId: dto.operatorId ?? null,
    });

    const productActualQty = await this.orderMaterialRepo.incrementActualQty(
      product.id,
      dto.qty,
    );
    const batchActualQty =
      await this.batchRepo.completeWithActualQtyIncrement(batch.id!, dto.qty);
    batch.actualQty = batchActualQty;
    batch.status = NSProduction.EBatchStatus.COMPLETED;
    const scheduleCompleted =
      await this.productionScheduleRepo.updateBatchStatusAtomic(
        batch.id!,
        NSProduction.EScheduleStatus.RELEASED,
        NSProduction.EScheduleStatus.COMPLETED,
      );
    if (!scheduleCompleted) {
      throw new BusinessException(
        `Batch "${batch.batchNumber}" does not have a RELEASED schedule`,
      );
    }

    const allBatches = await this.batchRepo.find({
      where: { productionOrderId: order.id! },
    });
    let orderStatus = order.status;
    if (
      shouldCompleteOrder(
        allBatches.map((b) => ({ id: b.id!, status: b.status })),
      )
    ) {
      order.status = NSProduction.EOrderStatus.COMPLETED;
      order.completedAt = completedAt;
      await this.productionOrderRepo.save(order);
      orderStatus = order.status;
    }

    const response: AcceptBatchCompletionResponseDto = {
      accepted: true,
      duplicate: false,
      productionOrderId: order.id!,
      orderNo: order.orderNo,
      orderStatus,
      batchId: batch.id!,
      batchNumber: batch.batchNumber,
      batchStatus: batch.status,
      batchActualQty,
      transactionId: txn.id!,
      orderMaterialId: product.id,
      productActualQty,
      externalId: dto.externalId,
    };

    await this.idempotencyRequestRepo.complete(reservation.id, response);
    await this.auditEventRepo.record({
      action: NSAudit.EAction.BATCH_COMPLETED,
      subjectType: 'BATCH',
      subjectId: batch.id!,
      externalId: dto.externalId,
      metadata: {
        productionOrderId: order.id!,
        orderNo: order.orderNo,
        batchNumber: batch.batchNumber,
        transactionId: txn.id!,
        qty: dto.qty,
        uom: dto.uom,
        operatorId: dto.operatorId ?? null,
        orderStatus,
      },
    });
    return response;
  }

  private hashRequest(dto: AcceptBatchCompletionDto): string {
    return hashIdempotencyPayload({
      version: 1,
      orderNo: dto.orderNo,
      batchNumber: dto.batchNumber,
      completedAt: new Date(dto.completedAt).toISOString(),
      qty: Number(dto.qty),
      uom: dto.uom,
      lotNumber: dto.lotNumber ?? null,
      operatorId: dto.operatorId ?? null,
    });
  }
}
