import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { NSProduction } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { ProductionScheduleEntity } from './production-schedule.entity';

@DefEntityRepository(ProductionScheduleEntity)
export class ProductionScheduleRepo extends PrimaryRepo<ProductionScheduleEntity> {
  findForUpdateByBatchId(
    batchId: string,
  ): Promise<ProductionScheduleEntity | null> {
    const qb = this.createQueryBuilder('schedule');
    if ((qb as any).queryRunner?.isTransactionActive) {
      qb.setLock('pessimistic_write');
    }
    return qb.where('schedule.batchId = :batchId', { batchId }).getOne();
  }

  findOverlapping(
    productionLineId: string,
    plannedStartAt: Date,
    plannedEndAt: Date,
    excludeId?: string,
  ): Promise<ProductionScheduleEntity[]> {
    const query = this.createQueryBuilder('schedule')
      .where('schedule.productionLineId = :productionLineId', {
        productionLineId,
      })
      .andWhere('schedule.status <> :cancelled', {
        cancelled: NSProduction.EScheduleStatus.CANCELLED,
      })
      .andWhere('schedule.plannedStartAt < :plannedEndAt', { plannedEndAt })
      .andWhere('schedule.plannedEndAt > :plannedStartAt', { plannedStartAt });
    if (excludeId) {
      query.andWhere('schedule.id <> :excludeId', { excludeId });
    }
    return query.getMany();
  }

  async getScheduledMinutes(
    shiftCalendarId: string,
    excludeId?: string,
  ): Promise<number> {
    const query = this.createQueryBuilder('schedule')
      .select(
        'COALESCE(SUM(EXTRACT(EPOCH FROM (schedule.plannedEndAt - schedule.plannedStartAt)) / 60), 0)',
        'minutes',
      )
      .where('schedule.shiftCalendarId = :shiftCalendarId', {
        shiftCalendarId,
      })
      .andWhere('schedule.status <> :cancelled', {
        cancelled: NSProduction.EScheduleStatus.CANCELLED,
      });
    if (excludeId) {
      query.andWhere('schedule.id <> :excludeId', { excludeId });
    }
    const result = await query.getRawOne<{ minutes: string }>();
    return Number(result?.minutes ?? 0);
  }

  findByOrder(productionOrderId: string): Promise<ProductionScheduleEntity[]> {
    return this.createQueryBuilder('schedule')
      .innerJoinAndSelect('schedule.batch', 'batch')
      .innerJoinAndSelect('schedule.shiftCalendar', 'shiftCalendar')
      .innerJoinAndSelect('shiftCalendar.shift', 'shift')
      .where('batch.productionOrderId = :productionOrderId', {
        productionOrderId,
      })
      .orderBy('schedule.plannedStartAt', 'ASC')
      .addOrderBy('batch.batchNumber', 'ASC')
      .getMany();
  }

  findByLineAndRange(
    productionLineId: string,
    from: Date,
    to: Date,
  ): Promise<ProductionScheduleEntity[]> {
    return this.createQueryBuilder('schedule')
      .leftJoinAndSelect('schedule.batch', 'batch')
      .leftJoinAndSelect('schedule.shiftCalendar', 'shiftCalendar')
      .leftJoinAndSelect('shiftCalendar.shift', 'shift')
      .where('schedule.productionLineId = :productionLineId', {
        productionLineId,
      })
      .andWhere('schedule.plannedStartAt < :to', { to })
      .andWhere('schedule.plannedEndAt > :from', { from })
      .orderBy('schedule.plannedStartAt', 'ASC')
      .addOrderBy('schedule.priority', 'DESC')
      .getMany();
  }

  async updateStatusAtomic(
    ids: string[],
    fromStatus: NSProduction.EScheduleStatus,
    toStatus: NSProduction.EScheduleStatus,
  ): Promise<number> {
    if (!ids.length) return 0;
    const result = await this.createQueryBuilder()
      .update(ProductionScheduleEntity)
      .set({ status: toStatus })
      .where('id IN (:...ids)', { ids })
      .andWhere('status = :fromStatus', { fromStatus })
      .execute();
    return result.affected ?? 0;
  }

  async updateBatchStatusAtomic(
    batchId: string,
    fromStatus: NSProduction.EScheduleStatus,
    toStatus: NSProduction.EScheduleStatus,
  ): Promise<boolean> {
    const result = await this.createQueryBuilder()
      .update(ProductionScheduleEntity)
      .set({ status: toStatus })
      .where('batchId = :batchId', { batchId })
      .andWhere('status = :fromStatus', { fromStatus })
      .execute();
    return (result.affected ?? 0) === 1;
  }
}
