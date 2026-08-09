import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ShiftCalendarEntity } from '../shift-calendar/shift-calendar.entity';
import { WorkCenterEntity } from '../work-center/work-center.entity';

@Entity('shift')
@Index(['workCenterId', 'code'], { unique: true })
export class ShiftEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  workCenterId: string;

  @ManyToOne(() => WorkCenterEntity, (workCenter) => workCenter.shifts, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'workCenterId' })
  workCenter?: WorkCenterEntity;

  @ApiProperty({ example: 'SHIFT-A' })
  @Column({ type: 'varchar', length: 64 })
  code: string;

  @ApiProperty({ example: 'Morning Shift' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ example: '06:00' })
  @Column({ type: 'time without time zone' })
  startTime: string;

  @ApiProperty({ example: '14:00' })
  @Column({ type: 'time without time zone' })
  endTime: string;

  @ApiProperty()
  @Column({ type: 'boolean' })
  crossesMidnight: boolean;

  @ApiProperty({ default: true })
  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => ShiftCalendarEntity, (calendar) => calendar.shift)
  calendars?: ShiftCalendarEntity[];
}
