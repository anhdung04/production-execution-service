import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { PrimaryRepo } from '../primary-base.repo';
import { BatchMaterialLotEntity } from './batch-material-lot.entity';

export interface IncrementOrCreateBatchMaterialLotInput {
  productionOrderId: string;
  batchId: string;
  orderMaterialId: string;
  itemId: string;
  itemCode: string;
  lotNumber: string;
  inventoryLotId?: string | null;
  qty: number;
  uom: string;
  materialTransactionId?: string | null;
}

@DefEntityRepository(BatchMaterialLotEntity)
export class BatchMaterialLotRepo extends PrimaryRepo<BatchMaterialLotEntity> {
  findByBatchId(batchId: string): Promise<BatchMaterialLotEntity[]> {
    return this.find({
      where: { batchId },
      order: { itemCode: 'ASC', lotNumber: 'ASC' },
    });
  }

  findByLotNumber(lotNumber: string): Promise<BatchMaterialLotEntity[]> {
    return this.find({
      where: { lotNumber },
      order: { createdDate: 'ASC' },
    });
  }

  /**
   * Upsert by (batchId, orderMaterialId, lotNumber): create or atomically
   * increment qty on repeat consume of the same lot.
   */
  async incrementOrCreate(
    input: IncrementOrCreateBatchMaterialLotInput,
  ): Promise<BatchMaterialLotEntity> {
    if (input.qty <= 0) {
      throw new BusinessException('Batch material lot qty must be > 0');
    }

    const existing = await this.createQueryBuilder('bml')
      .setLock('pessimistic_write')
      .where('bml.batchId = :batchId', { batchId: input.batchId })
      .andWhere('bml.orderMaterialId = :orderMaterialId', {
        orderMaterialId: input.orderMaterialId,
      })
      .andWhere('bml.lotNumber = :lotNumber', { lotNumber: input.lotNumber })
      .getOne();

    if (!existing) {
      return this.save({
        productionOrderId: input.productionOrderId,
        batchId: input.batchId,
        orderMaterialId: input.orderMaterialId,
        itemId: input.itemId,
        itemCode: input.itemCode,
        lotNumber: input.lotNumber,
        inventoryLotId: input.inventoryLotId ?? null,
        qty: input.qty,
        uom: input.uom,
        materialTransactionId: input.materialTransactionId ?? null,
      });
    }

    const result = await this.createQueryBuilder()
      .update(BatchMaterialLotEntity)
      .set({
        qty: () => '"qty" + :qty',
        materialTransactionId: input.materialTransactionId ?? null,
        inventoryLotId:
          input.inventoryLotId ?? existing.inventoryLotId ?? null,
      })
      .setParameter('qty', input.qty)
      .where('id = :id', { id: existing.id })
      .returning('*')
      .execute();

    const updated = (result.raw as BatchMaterialLotEntity[])[0];
    if (!updated) {
      throw new BusinessException(
        `Batch material lot "${existing.id}" could not be incremented`,
      );
    }
    return updated;
  }
}
