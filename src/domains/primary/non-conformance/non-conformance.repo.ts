import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { NSQuality } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { NonConformanceEntity } from './non-conformance.entity';

@DefEntityRepository(NonConformanceEntity)
export class NonConformanceRepo extends PrimaryRepo<NonConformanceEntity> {
  findPendingByBatchId(batchId: string): Promise<NonConformanceEntity[]> {
    return this.find({
      where: {
        batchId,
        dispositionStatus: NSQuality.EDispositionStatus.PENDING,
      },
      order: { createdDate: 'ASC' },
    });
  }

  findForUpdateById(id: string): Promise<NonConformanceEntity | null> {
    return this.createQueryBuilder('nc')
      .setLock('pessimistic_write')
      .where('nc.id = :id', { id })
      .getOne();
  }
}
