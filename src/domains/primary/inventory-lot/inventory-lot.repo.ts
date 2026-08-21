import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { PrimaryRepo } from '../primary-base.repo';
import { InventoryLotEntity } from './inventory-lot.entity';

@DefEntityRepository(InventoryLotEntity)
export class InventoryLotRepo extends PrimaryRepo<InventoryLotEntity> {
  findForUpdateById(id: string): Promise<InventoryLotEntity | null> {
    return this.createQueryBuilder('lot')
      .setLock('pessimistic_write')
      .where('lot.id = :id', { id })
      .getOne();
  }

  async reserve(id: string, qty: number): Promise<InventoryLotEntity> {
    if (qty <= 0) {
      throw new BusinessException('Reserve qty must be > 0');
    }

    const result = await this.createQueryBuilder()
      .update(InventoryLotEntity)
      .set({
        qtyReserved: () => '"qtyReserved" + :qty',
      })
      .setParameter('qty', qty)
      .where('id = :id', { id })
      .andWhere('"isActive" = true')
      .andWhere('"qtyOnHand" - "qtyReserved" >= :qty', { qty })
      .returning('*')
      .execute();

    const updated = (result.raw as InventoryLotEntity[])[0];
    if (!updated) {
      throw new BusinessException(
        `Inventory lot "${id}" cannot reserve ${qty} (insufficient available or inactive)`,
      );
    }
    return updated;
  }

  async release(id: string, qty: number): Promise<InventoryLotEntity> {
    if (qty <= 0) {
      throw new BusinessException('Release qty must be > 0');
    }

    const result = await this.createQueryBuilder()
      .update(InventoryLotEntity)
      .set({
        qtyReserved: () => '"qtyReserved" - :qty',
      })
      .setParameter('qty', qty)
      .where('id = :id', { id })
      .andWhere('"qtyReserved" >= :qty', { qty })
      .returning('*')
      .execute();

    const updated = (result.raw as InventoryLotEntity[])[0];
    if (!updated) {
      throw new BusinessException(
        `Inventory lot "${id}" cannot release ${qty} reserved`,
      );
    }
    return updated;
  }

  async issueFromReserve(
    id: string,
    qty: number,
  ): Promise<InventoryLotEntity> {
    if (qty <= 0) {
      throw new BusinessException('Issue qty must be > 0');
    }

    const result = await this.createQueryBuilder()
      .update(InventoryLotEntity)
      .set({
        qtyReserved: () => '"qtyReserved" - :qty',
        qtyOnHand: () => '"qtyOnHand" - :qty',
      })
      .setParameter('qty', qty)
      .where('id = :id', { id })
      .andWhere('"qtyReserved" >= :qty', { qty })
      .andWhere('"qtyOnHand" >= :qty', { qty })
      .returning('*')
      .execute();

    const updated = (result.raw as InventoryLotEntity[])[0];
    if (!updated) {
      throw new BusinessException(
        `Inventory lot "${id}" cannot issue ${qty} from reserve`,
      );
    }
    return updated;
  }

  async returnToOnHand(
    id: string,
    qty: number,
  ): Promise<InventoryLotEntity> {
    if (qty <= 0) {
      throw new BusinessException('Return qty must be > 0');
    }

    const result = await this.createQueryBuilder()
      .update(InventoryLotEntity)
      .set({
        qtyOnHand: () => '"qtyOnHand" + :qty',
      })
      .setParameter('qty', qty)
      .where('id = :id', { id })
      .returning('*')
      .execute();

    const updated = (result.raw as InventoryLotEntity[])[0];
    if (!updated) {
      throw new BusinessException(`Inventory lot "${id}" not found`);
    }
    return updated;
  }
}
