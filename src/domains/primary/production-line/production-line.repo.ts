import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { ProductionLineEntity } from './production-line.entity';

@DefEntityRepository(ProductionLineEntity)
export class ProductionLineRepo extends PrimaryRepo<ProductionLineEntity> {
  findForUpdateById(id: string): Promise<ProductionLineEntity | null> {
    return this.createQueryBuilder('productionLine')
      .setLock('pessimistic_write')
      .where('productionLine.id = :id', { id })
      .getOne();
  }
}
