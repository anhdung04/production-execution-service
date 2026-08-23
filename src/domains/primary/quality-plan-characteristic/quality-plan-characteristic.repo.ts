import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { QualityPlanCharacteristicEntity } from './quality-plan-characteristic.entity';

@DefEntityRepository(QualityPlanCharacteristicEntity)
export class QualityPlanCharacteristicRepo extends PrimaryRepo<QualityPlanCharacteristicEntity> {
  findByPlanId(qualityPlanId: string): Promise<QualityPlanCharacteristicEntity[]> {
    return this.find({
      where: { qualityPlanId },
      order: { sortOrder: 'ASC', characteristicCode: 'ASC' },
    });
  }
}
