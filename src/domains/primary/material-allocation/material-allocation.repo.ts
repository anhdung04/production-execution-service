import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { MaterialAllocationEntity } from './material-allocation.entity';

@DefEntityRepository(MaterialAllocationEntity)
export class MaterialAllocationRepo extends PrimaryRepo<MaterialAllocationEntity> {
  findForUpdateById(id: string): Promise<MaterialAllocationEntity | null> {
    return this.createQueryBuilder('allocation')
      .setLock('pessimistic_write')
      .where('allocation.id = :id', { id })
      .getOne();
  }

  findForUpdateByRequest(
    materialRequestId: string,
  ): Promise<MaterialAllocationEntity[]> {
    return this.createQueryBuilder('allocation')
      .setLock('pessimistic_write')
      .where('allocation.materialRequestId = :materialRequestId', {
        materialRequestId,
      })
      .orderBy('allocation.id', 'ASC')
      .getMany();
  }

  findForUpdateByIds(ids: string[]): Promise<MaterialAllocationEntity[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    return this.createQueryBuilder('allocation')
      .setLock('pessimistic_write')
      .where('allocation.id IN (:...ids)', { ids })
      .orderBy('allocation.id', 'ASC')
      .getMany();
  }
}
