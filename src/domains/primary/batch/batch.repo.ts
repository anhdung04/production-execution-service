import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { BatchEntity } from './batch.entity';

export interface BatchOutputQtys {
  actualQty: number;
  goodQty: number;
  rejectQty: number;
  scrapQty: number;
}

@DefEntityRepository(BatchEntity)
export class BatchRepo extends PrimaryRepo<BatchEntity> {
  findForUpdateById(id: string): Promise<BatchEntity | null> {
    const qb = this.createQueryBuilder('batch');
    if ((qb as any).queryRunner?.isTransactionActive) {
      qb.setLock('pessimistic_write');
    }
    return qb.where('batch.id = :id', { id }).getOne();
  }

  findForUpdate(
    productionOrderId: string,
    batchNumber: string,
  ): Promise<BatchEntity | null> {
    const qb = this.createQueryBuilder('batch');
    if ((qb as any).queryRunner?.isTransactionActive) {
      qb.setLock('pessimistic_write');
    }
    return qb
      .where('batch.productionOrderId = :productionOrderId', {
        productionOrderId,
      })
      .andWhere('batch.batchNumber = :batchNumber', { batchNumber })
      .getOne();
  }

  /**
   * Increment good/reject/scrap and actualQty (good only) while RUNNING.
   * Does not change status — use markCompleted for final completion.
   */
  async addOutputQty(
    id: string,
    goodQty: number,
    rejectQty = 0,
    scrapQty = 0,
  ): Promise<BatchOutputQtys> {
    const result = await this.createQueryBuilder()
      .update(BatchEntity)
      .set({
        actualQty: () => '"actualQty" + :goodQty',
        goodQty: () => '"goodQty" + :goodQty',
        rejectQty: () => '"rejectQty" + :rejectQty',
        scrapQty: () => '"scrapQty" + :scrapQty',
      })
      .setParameter('goodQty', goodQty)
      .setParameter('rejectQty', rejectQty)
      .setParameter('scrapQty', scrapQty)
      .where('id = :id', { id })
      .andWhere('status = :status', {
        status: NSProduction.EBatchStatus.RUNNING,
      })
      .returning('*')
      .execute();

    const updated = (result.raw as BatchEntity[])[0];
    if (!updated) {
      throw new BusinessException(
        `Batch "${id}" is no longer RUNNING and cannot accept output`,
      );
    }
    return {
      actualQty: Number(updated.actualQty),
      goodQty: Number(updated.goodQty),
      rejectQty: Number(updated.rejectQty),
      scrapQty: Number(updated.scrapQty),
    };
  }

  async markCompleted(id: string): Promise<void> {
    const result = await this.createQueryBuilder()
      .update(BatchEntity)
      .set({ status: NSProduction.EBatchStatus.COMPLETED })
      .where('id = :id', { id })
      .andWhere('status = :status', {
        status: NSProduction.EBatchStatus.RUNNING,
      })
      .execute();

    if ((result.affected ?? 0) !== 1) {
      throw new BusinessException(
        `Batch "${id}" is no longer RUNNING and cannot be completed`,
      );
    }
  }

  /**
   * @deprecated Prefer addOutputQty + markCompleted for partial/final flows.
   */
  async completeWithActualQtyIncrement(
    id: string,
    qty: number,
  ): Promise<number> {
    const qtys = await this.addOutputQty(id, qty, 0, 0);
    await this.markCompleted(id);
    return qtys.actualQty;
  }
}
