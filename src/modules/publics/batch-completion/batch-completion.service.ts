import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSAudit, NSMaterial, NSProduction } from '~/common/enums';
import {
  EIdempotencyOperation,
  hashIdempotencyPayload,
  IDEMPOTENCY_SOURCE_SCADA,
} from '~/common/helpers';
import {
  AuditEventRepo,
  BatchMaterialLotRepo,
  BatchRepo,
  FinishedGoodLotRepo,
  IdempotencyRequestRepo,
  InventoryLotRepo,
  LotGenealogyRepo,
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
  buildFinishedGoodLotNumber,
  scaleGenealogyQtys,
} from '~/modules/client/traceability/domain/lot-traceability';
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
    @InjectRepo(BatchMaterialLotRepo)
    private readonly batchMaterialLotRepo: BatchMaterialLotRepo,
    @InjectRepo(FinishedGoodLotRepo)
    private readonly finishedGoodLotRepo: FinishedGoodLotRepo,
    @InjectRepo(LotGenealogyRepo)
    private readonly lotGenealogyRepo: LotGenealogyRepo,
    @InjectRepo(InventoryLotRepo)
    private readonly inventoryLotRepo: InventoryLotRepo,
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

    const existingFgLot = await this.finishedGoodLotRepo.findByBatchId(
      batch.id!,
    );
    if (existingFgLot) {
      throw new BusinessException(
        `Finished good lot already exists for batch "${batch.batchNumber}"`,
      );
    }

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
    const finishedLotNumber = buildFinishedGoodLotNumber(
      order.finishedLotNumber,
      order.orderNo,
      batch.batchNumber,
      dto.lotNumber,
    )
      .trim()
      .toUpperCase();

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
      lotNumber: finishedLotNumber,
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

    const finishedGoodLot = await this.finishedGoodLotRepo.save({
      productionOrderId: order.id!,
      batchId: batch.id!,
      orderMaterialId: product.id,
      itemId: product.itemId,
      itemCode: product.itemCode,
      lotNumber: finishedLotNumber,
      qty: dto.qty,
      uom: dto.uom,
      materialTransactionId: txn.id!,
      producedAt: completedAt,
    });

    const inputLots = await this.batchMaterialLotRepo.findByBatchId(batch.id!);
    const genealogyEdges = scaleGenealogyQtys(
      finishedGoodLot.id!,
      finishedLotNumber,
      product.itemId,
      inputLots.map((lot) => ({
        id: lot.id!,
        lotNumber: lot.lotNumber,
        itemId: lot.itemId,
        itemCode: lot.itemCode,
        qty: Number(lot.qty),
        uom: lot.uom,
      })),
    );
    if (genealogyEdges.length > 0) {
      await this.lotGenealogyRepo.saves(genealogyEdges);
    }

    const existingFgInventory = await this.inventoryLotRepo.findOne({
      where: {
        itemId: product.itemId,
        lotNumber: finishedLotNumber,
        locationCode: '',
      },
    });
    if (!existingFgInventory) {
      await this.inventoryLotRepo.save({
        itemId: product.itemId,
        itemCode: product.itemCode,
        lotNumber: finishedLotNumber,
        qtyOnHand: dto.qty,
        qtyReserved: 0,
        uom: dto.uom,
        locationCode: '',
        expiryDate: null,
        status: NSMaterial.EInventoryLotStatus.AVAILABLE,
        isActive: true,
      });
    } else {
      await this.inventoryLotRepo.returnToOnHand(
        existingFgInventory.id!,
        dto.qty,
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
        lotNumber: finishedLotNumber,
        finishedGoodLotId: finishedGoodLot.id!,
        operatorId: dto.operatorId ?? null,
        orderStatus,
      },
    });
    await this.auditEventRepo.record({
      action: NSAudit.EAction.FINISHED_GOOD_LOT_CREATED,
      subjectType: 'FINISHED_GOOD_LOT',
      subjectId: finishedGoodLot.id!,
      externalId: dto.externalId,
      metadata: {
        productionOrderId: order.id!,
        batchId: batch.id!,
        lotNumber: finishedLotNumber,
        qty: dto.qty,
        uom: dto.uom,
        genealogyEdgeCount: genealogyEdges.length,
      },
    });
    if (genealogyEdges.length > 0) {
      await this.auditEventRepo.record({
        action: NSAudit.EAction.GENEALOGY_BUILT,
        subjectType: 'FINISHED_GOOD_LOT',
        subjectId: finishedGoodLot.id!,
        externalId: dto.externalId,
        metadata: {
          batchId: batch.id!,
          lotNumber: finishedLotNumber,
          edgeCount: genealogyEdges.length,
        },
      });
    }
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
