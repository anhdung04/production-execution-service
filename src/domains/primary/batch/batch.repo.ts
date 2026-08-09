import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { BatchEntity } from './batch.entity';

@DefEntityRepository(BatchEntity)
export class BatchRepo extends PrimaryRepo<BatchEntity> {
  findForUpdateById(id: string): Promise<BatchEntity | null> {
    return this.createQueryBuilder('batch')
      .setLock('pessimistic_write')
      .where('batch.id = :id', { id })
      .getOne();
  }

  findForUpdate(
    productionOrderId: string,
    batchNumber: string,
  ): Promise<BatchEntity | null> {
    return this.createQueryBuilder('batch')
      .setLock('pessimistic_write')
      .where('batch.productionOrderId = :productionOrderId', {
        productionOrderId,
      })
      .andWhere('batch.batchNumber = :batchNumber', { batchNumber })
      .getOne();
  }

  async completeWithActualQtyIncrement(
    id: string,
    qty: number,
  ): Promise<number> {
    const result = await this.createQueryBuilder()
      .update(BatchEntity)
      .set({
        actualQty: () => '"actualQty" + :qty',
        status: NSProduction.EBatchStatus.COMPLETED,
      })
      .setParameter('qty', qty)
      .where('id = :id', { id })
      .andWhere('status = :status', {
        status: NSProduction.EBatchStatus.RUNNING,
      })
      .returning('"actualQty"')
      .execute();

    const updated = (result.raw as Array<{ actualQty: number }>)[0];
    if (!updated) {
      throw new BusinessException(
        `Batch "${id}" is no longer RUNNING and cannot be completed`,
      );
    }
    return Number(updated.actualQty);
  }
}
