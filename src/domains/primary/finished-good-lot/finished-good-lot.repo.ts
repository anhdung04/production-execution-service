import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { FinishedGoodLotEntity } from './finished-good-lot.entity';

@DefEntityRepository(FinishedGoodLotEntity)
export class FinishedGoodLotRepo extends PrimaryRepo<FinishedGoodLotEntity> {
  findByBatchId(batchId: string): Promise<FinishedGoodLotEntity | null> {
    return this.findOne({ where: { batchId } });
  }

  findByLotNumber(lotNumber: string): Promise<FinishedGoodLotEntity[]> {
    return this.find({
      where: { lotNumber },
      order: { producedAt: 'ASC' },
    });
  }
}
