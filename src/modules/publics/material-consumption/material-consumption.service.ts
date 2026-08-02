import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { In } from 'typeorm';
import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';
import {
  BatchRepo,
  MaterialTransactionRepo,
  OrderMaterialRepo,
  ProductionOrderRepo,
} from '~/domains/primary';
import {
  addActualQty,
  assertBatchCanConsume,
  assertOrderCanConsume,
  assertUniqueItemCodes,
  nextBatchStatusAfterConsume,
  nextOrderStatusAfterConsume,
  resolveConsumableMaterial,
} from '~/modules/client/production/domain/apply-consumption';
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
    @InjectRepo(MaterialTransactionRepo)
    private readonly materialTransactionRepo: MaterialTransactionRepo,
  ) {}

  @DefTransaction()
  async accept(
    dto: AcceptMaterialConsumptionDto,
  ): Promise<AcceptMaterialConsumptionResponseDto> {
    const existing = await this.materialTransactionRepo.find({
      where: { externalId: dto.externalId },
      order: { createdDate: 'ASC' },
    });
    if (existing.length > 0) {
      return this.buildIdempotentResponse(dto, existing);
    }

    assertUniqueItemCodes(dto.lines.map((l) => l.itemCode));

    const order = await this.productionOrderRepo.findOne({
      where: { orderNo: dto.orderNo },
    });
    if (!order) {
      throw new BusinessException(
        `Production order "${dto.orderNo}" not found`,
      );
    }
    assertOrderCanConsume(order.status);

    const batch = await this.batchRepo.findOne({
      where: {
        productionOrderId: order.id!,
        batchNumber: dto.batchNumber,
      },
    });
    if (!batch) {
      throw new BusinessException(
        `Batch "${dto.batchNumber}" not found on order "${dto.orderNo}"`,
      );
    }
    assertBatchCanConsume(batch.status);

    const materials = await this.orderMaterialRepo.find({
      where: { productionOrderId: order.id! },
    });

    const consumedAt = new Date(dto.consumedAt);
    const lineResults: MaterialConsumptionLineResultDto[] = [];

    for (const line of dto.lines) {
      const material = resolveConsumableMaterial(
        materials.map((m) => ({
          id: m.id!,
          itemId: m.itemId,
          itemCode: m.itemCode,
          lineType: m.lineType,
          planQty: Number(m.planQty),
          actualQty: Number(m.actualQty),
          uom: m.uom,
        })),
        line.itemCode,
        line.uom,
      );

      const newActualQty = addActualQty(material.actualQty, line.qty);

      const txn = await this.materialTransactionRepo.save({
        productionOrderId: order.id!,
        batchId: batch.id!,
        orderMaterialId: material.id,
        itemId: material.itemId,
        itemCode: material.itemCode,
        transactionType: NSProduction.ETransactionType.WIP_ISSUE,
        qty: line.qty,
        uom: line.uom,
        lotNumber: line.lotNumber ?? null,
        externalId: dto.externalId,
        consumedAt,
        operatorId: dto.operatorId ?? null,
      });

      const materialEntity = materials.find((m) => m.id === material.id)!;
      materialEntity.actualQty = newActualQty;
      await this.orderMaterialRepo.save(materialEntity);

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

    return {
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
  }

  private async buildIdempotentResponse(
    dto: AcceptMaterialConsumptionDto,
    existingTxns: Array<{
      id?: string;
      productionOrderId: string;
      batchId: string;
      orderMaterialId: string;
      itemCode: string;
      qty: number;
      uom: string;
    }>,
  ): Promise<AcceptMaterialConsumptionResponseDto> {
    const first = existingTxns[0];
    const order = await this.productionOrderRepo.findOne({
      where: { id: first.productionOrderId },
    });
    const batch = await this.batchRepo.findOne({
      where: { id: first.batchId },
    });
    if (!order || !batch) {
      throw new BusinessException(
        `Idempotent replay failed for externalId "${dto.externalId}"`,
      );
    }

    const materialIds = [...new Set(existingTxns.map((t) => t.orderMaterialId))];
    const materials = await this.orderMaterialRepo.find({
      where: { id: In(materialIds) },
    });
    const actualById = new Map(
      materials.map((m) => [m.id!, Number(m.actualQty)]),
    );

    return {
      accepted: true,
      duplicate: true,
      productionOrderId: order.id!,
      orderNo: order.orderNo,
      orderStatus: order.status,
      batchId: batch.id!,
      batchNumber: batch.batchNumber,
      batchStatus: batch.status,
      externalId: dto.externalId,
      lines: existingTxns.map((t) => ({
        transactionId: t.id!,
        itemCode: t.itemCode,
        qty: Number(t.qty),
        uom: t.uom,
        orderMaterialId: t.orderMaterialId,
        actualQty: actualById.get(t.orderMaterialId) ?? 0,
      })),
    };
  }
}
