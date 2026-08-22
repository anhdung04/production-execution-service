import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { LotGenealogyEntity } from './lot-genealogy.entity';

@DefEntityRepository(LotGenealogyEntity)
export class LotGenealogyRepo extends PrimaryRepo<LotGenealogyEntity> {
  findByFinishedGoodLotId(
    finishedGoodLotId: string,
  ): Promise<LotGenealogyEntity[]> {
    return this.find({
      where: { finishedGoodLotId },
      order: { inputItemCode: 'ASC', inputLotNumber: 'ASC' },
    });
  }

  findByInputLotNumber(inputLotNumber: string): Promise<LotGenealogyEntity[]> {
    return this.find({
      where: { inputLotNumber },
      order: { createdDate: 'ASC' },
    });
  }

  findByOutputLotNumber(
    outputLotNumber: string,
  ): Promise<LotGenealogyEntity[]> {
    return this.find({
      where: { outputLotNumber },
      order: { inputItemCode: 'ASC', inputLotNumber: 'ASC' },
    });
  }
}
