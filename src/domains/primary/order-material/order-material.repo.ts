import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { OrderMaterialEntity } from './order-material.entity';

export interface OrderMaterialQtyDelta {
  requestedQty?: number;
  allocatedQty?: number;
  issuedQty?: number;
  returnedQty?: number;
}

@DefEntityRepository(OrderMaterialEntity)
export class OrderMaterialRepo extends PrimaryRepo<OrderMaterialEntity> {
  findForUpdateByOrder(
    productionOrderId: string,
  ): Promise<OrderMaterialEntity[]> {
    const qb = this.createQueryBuilder('material');
    if ((qb as any).queryRunner?.isTransactionActive) {
      qb.setLock('pessimistic_write');
    }
    return qb
      .where('material.productionOrderId = :productionOrderId', {
        productionOrderId,
      })
      .orderBy('material.id', 'ASC')
      .getMany();
  }

  findProductLineByOrder(
    productionOrderId: string,
  ): Promise<OrderMaterialEntity | null> {
    return this.findOne({
      where: {
        productionOrderId,
        lineType: NSProduction.ELineType.PRO,
      },
    });
  }

  findForUpdateById(id: string): Promise<OrderMaterialEntity | null> {
    const qb = this.createQueryBuilder('material');
    if ((qb as any).queryRunner?.isTransactionActive) {
      qb.setLock('pessimistic_write');
    }
    return qb.where('material.id = :id', { id }).getOne();
  }

  findForUpdateByIds(ids: string[]): Promise<OrderMaterialEntity[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    const qb = this.createQueryBuilder('material');
    if ((qb as any).queryRunner?.isTransactionActive) {
      qb.setLock('pessimistic_write');
    }
    return qb
      .where('material.id IN (:...ids)', { ids })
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

  async applyQtyDelta(
    id: string,
    delta: OrderMaterialQtyDelta,
  ): Promise<OrderMaterialEntity> {
    const sets: Record<string, () => string> = {};
    const params: Record<string, number | string> = { id };

    if (delta.requestedQty !== undefined) {
      sets.requestedQty = () => '"requestedQty" + :requestedQtyDelta';
      params.requestedQtyDelta = delta.requestedQty;
    }
    if (delta.allocatedQty !== undefined) {
      sets.allocatedQty = () => '"allocatedQty" + :allocatedQtyDelta';
      params.allocatedQtyDelta = delta.allocatedQty;
    }
    if (delta.issuedQty !== undefined) {
      sets.issuedQty = () => '"issuedQty" + :issuedQtyDelta';
      params.issuedQtyDelta = delta.issuedQty;
    }
    if (delta.returnedQty !== undefined) {
      sets.returnedQty = () => '"returnedQty" + :returnedQtyDelta';
      params.returnedQtyDelta = delta.returnedQty;
    }

    if (Object.keys(sets).length === 0) {
      const current = await this.findOne({ where: { id } });
      if (!current) {
        throw new BusinessException(`Order material "${id}" not found`);
      }
      return current;
    }

    const result = await this.createQueryBuilder()
      .update(OrderMaterialEntity)
      .set(sets)
      .where('id = :id', { id })
      .setParameters(params)
      .returning('*')
      .execute();

    const updated = (result.raw as OrderMaterialEntity[])[0];
    if (!updated) {
      throw new BusinessException(`Order material "${id}" not found`);
    }
    return updated;
  }
}
