import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { MaterialRequestLineEntity } from './material-request-line.entity';

@DefEntityRepository(MaterialRequestLineEntity)
export class MaterialRequestLineRepo extends PrimaryRepo<MaterialRequestLineEntity> {
  findForUpdateByRequest(
    materialRequestId: string,
  ): Promise<MaterialRequestLineEntity[]> {
    return this.createQueryBuilder('line')
      .setLock('pessimistic_write')
      .where('line.materialRequestId = :materialRequestId', {
        materialRequestId,
      })
      .orderBy('line.id', 'ASC')
      .getMany();
  }

  findForUpdateById(
    id: string,
  ): Promise<MaterialRequestLineEntity | null> {
    return this.createQueryBuilder('line')
      .setLock('pessimistic_write')
      .where('line.id = :id', { id })
      .getOne();
  }
}
