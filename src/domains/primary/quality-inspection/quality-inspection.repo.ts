import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { NSQuality } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { QualityInspectionEntity } from './quality-inspection.entity';

@DefEntityRepository(QualityInspectionEntity)
export class QualityInspectionRepo extends PrimaryRepo<QualityInspectionEntity> {
  findForUpdateById(id: string): Promise<QualityInspectionEntity | null> {
    return this.createQueryBuilder('inspection')
      .setLock('pessimistic_write')
      .where('inspection.id = :id', { id })
      .getOne();
  }

  findByBatchId(batchId: string): Promise<QualityInspectionEntity[]> {
    return this.find({
      where: { batchId },
      relations: ['results'],
      order: { createdDate: 'DESC' },
    });
  }

  findOpenByBatchId(batchId: string): Promise<QualityInspectionEntity | null> {
    return this.findOne({
      where: {
        batchId,
        status: NSQuality.EInspectionStatus.IN_PROGRESS,
      },
    });
  }

  findLatestCompletedByBatchId(
    batchId: string,
  ): Promise<QualityInspectionEntity | null> {
    return this.findOne({
      where: {
        batchId,
        status: NSQuality.EInspectionStatus.COMPLETED,
      },
      order: { completedAt: 'DESC' },
    });
  }
}
