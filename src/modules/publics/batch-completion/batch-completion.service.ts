import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSAudit, NSMaterial, NSProduction, NSQuality } from '~/common/enums';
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
  assertBatchCanAcceptOutput,
  assertBatchCanFinalComplete,
  assertOrderCanComplete,
  isFinalCompletion,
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
    const isFinal = isFinalCompletion(dto.isFinal);
    const rejectQty = Number(dto.rejectQty ?? 0);
    const scrapQty = Number(dto.scrapQty ?? 0);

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
    if (isFinal) {
      assertBatchCanFinalComplete(batch.status);
    } else {
      assertBatchCanAcceptOutput(batch.status);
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
    const outputQtys = await this.batchRepo.addOutputQty(
      batch.id!,
      dto.qty,
      rejectQty,
      scrapQty,
    );
    batch.actualQty = outputQtys.actualQty;
    batch.goodQty = outputQtys.goodQty;
    batch.rejectQty = outputQtys.rejectQty;
    batch.scrapQty = outputQtys.scrapQty;

    let finishedGoodLotId: string | null = null;
    let genealogyEdgeCount = 0;

    if (isFinal) {
      const existingFgLot = await this.finishedGoodLotRepo.findByBatchId(
        batch.id!,
      );
      if (existingFgLot) {
        throw new BusinessException(
          `Finished good lot already exists for batch "${batch.batchNumber}"`,
        );
      }

      await this.batchRepo.markCompleted(batch.id!);
      batch.status = NSProduction.EBatchStatus.COMPLETED;
      batch.qcStatus = NSQuality.EQcStatus.QC_PENDING;
      await this.batchRepo.save({
        id: batch.id!,
        qcStatus: NSQuality.EQcStatus.QC_PENDING,
      });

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
        qty: outputQtys.goodQty,
        uom: dto.uom,
        materialTransactionId: txn.id!,
        producedAt: completedAt,
        qcStatus: NSQuality.EQcStatus.QC_PENDING,
      });
      finishedGoodLotId = finishedGoodLot.id!;

      const inputLots = await this.batchMaterialLotRepo.findByBatchId(
        batch.id!,
      );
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
      genealogyEdgeCount = genealogyEdges.length;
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
          qtyOnHand: outputQtys.goodQty,
          qtyReserved: 0,
          uom: dto.uom,
          locationCode: '',
          expiryDate: null,
          status: NSMaterial.EInventoryLotStatus.HOLD,
          isActive: true,
        });
      } else {
        await this.inventoryLotRepo.returnToOnHand(
          existingFgInventory.id!,
          outputQtys.goodQty,
        );
        existingFgInventory.status = NSMaterial.EInventoryLotStatus.HOLD;
        await this.inventoryLotRepo.save(existingFgInventory);
      }
    }

    const allBatches = await this.batchRepo.find({
      where: { productionOrderId: order.id! },
    });
    // Reflect this batch's in-memory status for order completion check
    const batchStatuses = allBatches.map((b) =>
      b.id === batch.id
        ? { id: b.id!, status: batch.status }
        : { id: b.id!, status: b.status },
    );

    let orderStatus = order.status;
    if (isFinal && shouldCompleteOrder(batchStatuses)) {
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
      batchActualQty: outputQtys.actualQty,
      batchGoodQty: outputQtys.goodQty,
      batchRejectQty: outputQtys.rejectQty,
      batchScrapQty: outputQtys.scrapQty,
      isFinal,
      transactionId: txn.id!,
      orderMaterialId: product.id,
      productActualQty,
      externalId: dto.externalId,
    };

    await this.idempotencyRequestRepo.complete(reservation.id, response);

    if (isFinal) {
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
          rejectQty,
          scrapQty,
          goodQtyTotal: outputQtys.goodQty,
          uom: dto.uom,
          lotNumber: finishedLotNumber,
          finishedGoodLotId,
          operatorId: dto.operatorId ?? null,
          orderStatus,
          isFinal: true,
        },
      });
      if (finishedGoodLotId) {
        await this.auditEventRepo.record({
          action: NSAudit.EAction.FINISHED_GOOD_LOT_CREATED,
          subjectType: 'FINISHED_GOOD_LOT',
          subjectId: finishedGoodLotId,
          externalId: dto.externalId,
          metadata: {
            productionOrderId: order.id!,
            batchId: batch.id!,
            lotNumber: finishedLotNumber,
            qty: outputQtys.goodQty,
            uom: dto.uom,
            genealogyEdgeCount,
          },
        });
      }
      if (genealogyEdgeCount > 0 && finishedGoodLotId) {
        await this.auditEventRepo.record({
          action: NSAudit.EAction.GENEALOGY_BUILT,
          subjectType: 'FINISHED_GOOD_LOT',
          subjectId: finishedGoodLotId,
          externalId: dto.externalId,
          metadata: {
            batchId: batch.id!,
            lotNumber: finishedLotNumber,
            edgeCount: genealogyEdgeCount,
          },
        });
      }
    } else {
      await this.auditEventRepo.record({
        action: NSAudit.EAction.BATCH_OUTPUT_RECORDED,
        subjectType: 'BATCH',
        subjectId: batch.id!,
        externalId: dto.externalId,
        metadata: {
          productionOrderId: order.id!,
          orderNo: order.orderNo,
          batchNumber: batch.batchNumber,
          transactionId: txn.id!,
          qty: dto.qty,
          rejectQty,
          scrapQty,
          goodQtyTotal: outputQtys.goodQty,
          uom: dto.uom,
          operatorId: dto.operatorId ?? null,
          isFinal: false,
          batchStatus: batch.status,
        },
      });
    }

    return response;
  }

  private hashRequest(dto: AcceptBatchCompletionDto): string {
    return hashIdempotencyPayload({
      version: 2,
      orderNo: dto.orderNo,
      batchNumber: dto.batchNumber,
      completedAt: new Date(dto.completedAt).toISOString(),
      qty: Number(dto.qty),
      rejectQty: Number(dto.rejectQty ?? 0),
      scrapQty: Number(dto.scrapQty ?? 0),
      isFinal: isFinalCompletion(dto.isFinal),
      uom: dto.uom,
      lotNumber: dto.lotNumber ?? null,
      operatorId: dto.operatorId ?? null,
    });
  }
}
