import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { In, Not } from 'typeorm';
import { NSMaterial } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { MaterialRequestEntity } from './material-request.entity';

@DefEntityRepository(MaterialRequestEntity)
export class MaterialRequestRepo extends PrimaryRepo<MaterialRequestEntity> {
  findForUpdateById(id: string): Promise<MaterialRequestEntity | null> {
    return this.createQueryBuilder('request')
      .setLock('pessimistic_write')
      .where('request.id = :id', { id })
      .getOne();
  }

  async hasActivePrepForOrder(productionOrderId: string): Promise<boolean> {
    const count = await this.count({
      where: {
        productionOrderId,
        status: Not(NSMaterial.EMaterialRequestStatus.CANCELLED),
      },
    });
    return count > 0;
  }

  findOpenByOrder(
    productionOrderId: string,
  ): Promise<MaterialRequestEntity[]> {
    return this.find({
      where: {
        productionOrderId,
        status: In([
          NSMaterial.EMaterialRequestStatus.DRAFT,
          NSMaterial.EMaterialRequestStatus.SUBMITTED,
          NSMaterial.EMaterialRequestStatus.APPROVED,
          NSMaterial.EMaterialRequestStatus.CLOSED,
        ]),
      },
      relations: ['lines'],
    });
  }
}
