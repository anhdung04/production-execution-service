import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { NSProduction } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { BatchEntity } from '../batch/batch.entity';
import { ProductionLineEntity } from '../production-line/production-line.entity';
import { ShiftCalendarEntity } from '../shift-calendar/shift-calendar.entity';

@Entity('production_schedule')
export class ProductionScheduleEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index({ unique: true })
  @Column({ type: 'uuid' })
  batchId: string;

  @ManyToOne(() => BatchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'batchId' })
  batch?: BatchEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  productionLineId: string;

  @ManyToOne(() => ProductionLineEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'productionLineId' })
  productionLine?: ProductionLineEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  shiftCalendarId: string;

  @ManyToOne(() => ShiftCalendarEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'shiftCalendarId' })
  shiftCalendar?: ShiftCalendarEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'timestamptz' })
  plannedStartAt: Date;

  @ApiProperty()
  @Index()
  @Column({ type: 'timestamptz' })
  plannedEndAt: Date;

  @ApiProperty({ default: 0 })
  @Column({ type: 'int', default: 0 })
  priority: number;

  @ApiProperty({
    enum: NSProduction.EScheduleStatus,
    default: NSProduction.EScheduleStatus.CONFIRMED,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSProduction.EScheduleStatus.CONFIRMED,
  })
  status: NSProduction.EScheduleStatus;
}
