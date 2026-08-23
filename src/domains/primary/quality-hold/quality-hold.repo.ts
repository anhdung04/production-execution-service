import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { NSQuality } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { QualityHoldEntity } from './quality-hold.entity';

@DefEntityRepository(QualityHoldEntity)
export class QualityHoldRepo extends PrimaryRepo<QualityHoldEntity> {
  findActiveByBatchId(batchId: string): Promise<QualityHoldEntity | null> {
    return this.findOne({
      where: { batchId, status: NSQuality.EHoldStatus.ACTIVE },
      order: { createdDate: 'DESC' },
    });
  }

  findForUpdateById(id: string): Promise<QualityHoldEntity | null> {
    return this.createQueryBuilder('hold')
      .setLock('pessimistic_write')
      .where('hold.id = :id', { id })
      .getOne();
  }
}
