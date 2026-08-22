import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { In } from 'typeorm';
import { BusinessException } from '~/@systems/exceptions';
import { NSAudit, NSProduction } from '~/common/enums';
import {
  EIdempotencyOperation,
  hashIdempotencyPayload,
  IDEMPOTENCY_SOURCE_SCADA,
} from '~/common/helpers';
import {
  AuditEventRepo,
  BatchMaterialLotRepo,
  BatchRepo,
  IdempotencyRequestRepo,
  InventoryLotRepo,
  ItemRepo,
  MaterialRequestRepo,
  MaterialTransactionRepo,
  OrderMaterialRepo,
  ProductionOrderRepo,
} from '~/domains/primary';
import {
  addActualQty,
  assertBatchCanConsume,
  assertConsumptionAgainstPrep,
  assertOrderCanConsume,
  assertUniqueItemCodes,
  nextBatchStatusAfterConsume,
  nextOrderStatusAfterConsume,
  resolveConsumableMaterial,
} from '~/modules/client/production/domain/apply-consumption';
import {
  assertLotConsumable,
  assertLotNumberRequired,
} from '~/modules/client/traceability/domain/lot-traceability';
import {
  AcceptMaterialConsumptionDto,
  AcceptMaterialConsumptionResponseDto,
  MaterialConsumptionLineResultDto,
} from './dto/material-consumption.dto';

@Injectable()
export class MaterialConsumptionService {
  constructor(
    @InjectRepo(ProductionOrderRepo)
    private readonly productionOrderRepo: ProductionOrderRepo,
    @InjectRepo(BatchRepo)
    private readonly batchRepo: BatchRepo,
    @InjectRepo(OrderMaterialRepo)
    private readonly orderMaterialRepo: OrderMaterialRepo,
    @InjectRepo(MaterialRequestRepo)
    private readonly materialRequestRepo: MaterialRequestRepo,
    @InjectRepo(MaterialTransactionRepo)
    private readonly materialTransactionRepo: MaterialTransactionRepo,
    @InjectRepo(IdempotencyRequestRepo)
    private readonly idempotencyRequestRepo: IdempotencyRequestRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
    @InjectRepo(ItemRepo)
    private readonly itemRepo: ItemRepo,
    @InjectRepo(InventoryLotRepo)
    private readonly inventoryLotRepo: InventoryLotRepo,
    @InjectRepo(BatchMaterialLotRepo)
    private readonly batchMaterialLotRepo: BatchMaterialLotRepo,
  ) {}

  @DefTransaction()
  async accept(
    dto: AcceptMaterialConsumptionDto,
  ): Promise<AcceptMaterialConsumptionResponseDto> {
    assertUniqueItemCodes(dto.lines.map((l) => l.itemCode));

    const reservation =
      await this.idempotencyRequestRepo.reserve<AcceptMaterialConsumptionResponseDto>(
        {
          sourceSystem: IDEMPOTENCY_SOURCE_SCADA,
          operation: EIdempotencyOperation.MATERIAL_CONSUMPTION,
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
    assertOrderCanConsume(order.status);

    const batch = await this.batchRepo.findForUpdate(
      order.id!,
      dto.batchNumber,
    );
    if (!batch) {
      throw new BusinessException(
        `Batch "${dto.batchNumber}" not found on order "${dto.orderNo}"`,
      );
    }
    assertBatchCanConsume(batch.status);

    const materials = await this.orderMaterialRepo.findForUpdateByOrder(
      order.id!,
    );
    const hasActiveMaterialPrep =
      await this.materialRequestRepo.hasActivePrepForOrder(order.id!);

    const itemIds = [...new Set(materials.map((m) => m.itemId))];
    const items = await this.itemRepo.find({
      where: { id: In(itemIds) },
    });
    const itemById = new Map(items.map((item) => [item.id!, item]));

    const consumedAt = new Date(dto.consumedAt);
    const lineResults: MaterialConsumptionLineResultDto[] = [];
    const lotNumbers: string[] = [];

    for (const line of dto.lines) {
      const material = resolveConsumableMaterial(
        materials.map((m) => ({
          id: m.id!,
          itemId: m.itemId,
          itemCode: m.itemCode,
          lineType: m.lineType,
          planQty: Number(m.planQty),
          actualQty: Number(m.actualQty),
          issuedQty: Number(m.issuedQty),
          returnedQty: Number(m.returnedQty),
          uom: m.uom,
        })),
        line.itemCode,
        line.uom,
      );

      const item = itemById.get(material.itemId);
      if (!item) {
        throw new BusinessException(
          `Item "${material.itemCode}" (${material.itemId}) not found`,
        );
      }

      const lotNumber = line.lotNumber?.trim()
        ? line.lotNumber.trim().toUpperCase()
        : null;
      assertLotNumberRequired(item.lotControlled, lotNumber);

      let inventoryLotId: string | null = null;
      if (lotNumber) {
        const inventoryLot =
          await this.inventoryLotRepo.findByItemAndLotNumber(
            material.itemId,
            lotNumber,
          );
        if (!inventoryLot) {
          if (item.lotControlled) {
            throw new BusinessException(
              `Inventory lot "${lotNumber}" not found for item "${material.itemCode}"`,
            );
          }
        } else {
          assertLotConsumable(
            {
              isActive: inventoryLot.isActive,
              status: inventoryLot.status,
              expiryDate: inventoryLot.expiryDate,
            },
            consumedAt,
          );
          inventoryLotId = inventoryLot.id!;

          // S13 issue already deducted on-hand; avoid double deduct when prep exists.
          if (!hasActiveMaterialPrep) {
            await this.inventoryLotRepo.consumeFromOnHand(
              inventoryLot.id!,
              line.qty,
            );
          }
        }
      }

      assertConsumptionAgainstPrep(
        hasActiveMaterialPrep,
        material,
        line.qty,
      );
      addActualQty(material.actualQty, line.qty);

      const txn = await this.materialTransactionRepo.save({
        productionOrderId: order.id!,
        batchId: batch.id!,
        orderMaterialId: material.id,
        itemId: material.itemId,
        itemCode: material.itemCode,
        transactionType: NSProduction.ETransactionType.WIP_ISSUE,
        qty: line.qty,
        uom: line.uom,
        lotNumber,
        externalId: dto.externalId,
        consumedAt,
        operatorId: dto.operatorId ?? null,
      });

      if (lotNumber) {
        await this.batchMaterialLotRepo.incrementOrCreate({
          productionOrderId: order.id!,
          batchId: batch.id!,
          orderMaterialId: material.id,
          itemId: material.itemId,
          itemCode: material.itemCode,
          lotNumber,
          inventoryLotId,
          qty: line.qty,
          uom: line.uom,
          materialTransactionId: txn.id!,
        });
        lotNumbers.push(lotNumber);
      }

      const newActualQty = await this.orderMaterialRepo.incrementActualQty(
        material.id,
        line.qty,
      );
      const materialEntity = materials.find((m) => m.id === material.id)!;
      materialEntity.actualQty = newActualQty;

      lineResults.push({
        transactionId: txn.id!,
        itemCode: line.itemCode,
        qty: line.qty,
        uom: line.uom,
        orderMaterialId: material.id,
        actualQty: newActualQty,
      });
    }

    const nextOrderStatus = nextOrderStatusAfterConsume(order.status);
    if (nextOrderStatus !== order.status) {
      order.status = nextOrderStatus;
      await this.productionOrderRepo.save(order);
    }

    const nextBatchStatus = nextBatchStatusAfterConsume(batch.status);
    if (nextBatchStatus !== batch.status) {
      batch.status = nextBatchStatus;
      await this.batchRepo.save(batch);
    }

    const response: AcceptMaterialConsumptionResponseDto = {
      accepted: true,
      duplicate: false,
      productionOrderId: order.id!,
      orderNo: order.orderNo,
      orderStatus: nextOrderStatus,
      batchId: batch.id!,
      batchNumber: batch.batchNumber,
      batchStatus: nextBatchStatus,
      externalId: dto.externalId,
      lines: lineResults,
    };

    await this.idempotencyRequestRepo.complete(reservation.id, response);
    await this.auditEventRepo.record({
      action: NSAudit.EAction.MATERIAL_CONSUMED,
      subjectType: 'BATCH',
      subjectId: batch.id!,
      externalId: dto.externalId,
      metadata: {
        productionOrderId: order.id!,
        orderNo: order.orderNo,
        batchNumber: batch.batchNumber,
        operatorId: dto.operatorId ?? null,
        lineCount: lineResults.length,
        transactionIds: lineResults.map((line) => line.transactionId),
        lotNumbers,
      },
    });
    return response;
  }

  private hashRequest(dto: AcceptMaterialConsumptionDto): string {
    return hashIdempotencyPayload({
      version: 1,
      orderNo: dto.orderNo,
      batchNumber: dto.batchNumber,
      consumedAt: new Date(dto.consumedAt).toISOString(),
      operatorId: dto.operatorId ?? null,
      lines: [...dto.lines]
        .sort((a, b) => a.itemCode.localeCompare(b.itemCode))
        .map((line) => ({
          itemCode: line.itemCode,
          qty: Number(line.qty),
          uom: line.uom,
          lotNumber: line.lotNumber ?? null,
        })),
    });
  }
}
