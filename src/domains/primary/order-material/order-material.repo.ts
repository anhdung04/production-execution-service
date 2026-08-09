import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { PrimaryRepo } from '../primary-base.repo';
import { OrderMaterialEntity } from './order-material.entity';

@DefEntityRepository(OrderMaterialEntity)
export class OrderMaterialRepo extends PrimaryRepo<OrderMaterialEntity> {
  findForUpdateByOrder(
    productionOrderId: string,
  ): Promise<OrderMaterialEntity[]> {
    return this.createQueryBuilder('material')
      .setLock('pessimistic_write')
      .where('material.productionOrderId = :productionOrderId', {
        productionOrderId,
      })
      .orderBy('material.id', 'ASC')
      .getMany();
  }

  async incrementActualQty(id: string, qty: number): Promise<number> {
    const result = await this.createQueryBuilder()
      .update(OrderMaterialEntity)
      .set({
        actualQty: () => '"actualQty" + :qty',
      })
      .setParameter('qty', qty)
      .where('id = :id', { id })
      .returning('"actualQty"')
      .execute();

    const updated = (result.raw as Array<{ actualQty: number }>)[0];
    if (!updated) {
      throw new BusinessException(`Order material "${id}" not found`);
    }
    return Number(updated.actualQty);
  }
}
