import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { NSQuality } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { QualityPlanEntity } from './quality-plan.entity';

@DefEntityRepository(QualityPlanEntity)
export class QualityPlanRepo extends PrimaryRepo<QualityPlanEntity> {
  findActiveByItemId(itemId: string): Promise<QualityPlanEntity | null> {
    return this.findOne({
      where: { itemId, status: NSQuality.EPlanStatus.ACTIVE },
      relations: ['characteristics'],
      order: { versionNo: 'DESC' },
    });
  }

  findForUpdateById(id: string): Promise<QualityPlanEntity | null> {
    return this.createQueryBuilder('plan')
      .setLock('pessimistic_write')
      .where('plan.id = :id', { id })
      .getOne();
  }
}
