import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';
import {
  BatchRepo,
  MaterialTransactionEntity,
  MaterialTransactionRepo,
  OrderMaterialRepo,
  ProductionOrderRepo,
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
  ) {}

  @DefTransaction()
  async accept(
    dto: AcceptBatchCompletionDto,
  ): Promise<AcceptBatchCompletionResponseDto> {
    const existing = await this.materialTransactionRepo.findOne({
      where: {
        externalId: dto.externalId,
        transactionType: NSProduction.ETransactionType.WIP_COMPLETION,
      },
    });
    if (existing) {
      return this.buildIdempotentResponse(existing);
    }

    const order = await this.productionOrderRepo.findOne({
      where: { orderNo: dto.orderNo },
    });
    if (!order) {
      throw new BusinessException(
        `Production order "${dto.orderNo}" not found`,
      );
    }
    assertOrderCanComplete(order.status);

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
    assertBatchCanComplete(batch.status);

    const materials = await this.orderMaterialRepo.find({
      where: { productionOrderId: order.id! },
    });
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
    const productActualQty = addActualQty(product.actualQty, dto.qty);
    const batchActualQty = addActualQty(Number(batch.actualQty), dto.qty);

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

    const productEntity = materials.find((m) => m.id === product.id)!;
    productEntity.actualQty = productActualQty;
    await this.orderMaterialRepo.save(productEntity);

    batch.actualQty = batchActualQty;
    batch.status = NSProduction.EBatchStatus.COMPLETED;
    await this.batchRepo.save(batch);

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

    return {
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
  }

  private async buildIdempotentResponse(
    existing: MaterialTransactionEntity,
  ): Promise<AcceptBatchCompletionResponseDto> {
    const order = await this.productionOrderRepo.findOne({
      where: { id: existing.productionOrderId },
    });
    const batch = await this.batchRepo.findOne({
      where: { id: existing.batchId },
    });
    const product = await this.orderMaterialRepo.findOne({
      where: { id: existing.orderMaterialId },
    });
    if (!order || !batch || !product) {
      throw new BusinessException(
        `Idempotent replay failed for externalId "${existing.externalId}"`,
      );
    }

    return {
      accepted: true,
      duplicate: true,
      productionOrderId: order.id!,
      orderNo: order.orderNo,
      orderStatus: order.status,
      batchId: batch.id!,
      batchNumber: batch.batchNumber,
      batchStatus: batch.status,
      batchActualQty: Number(batch.actualQty),
      transactionId: existing.id!,
      orderMaterialId: product.id!,
      productActualQty: Number(product.actualQty),
      externalId: existing.externalId,
    };
  }
}
