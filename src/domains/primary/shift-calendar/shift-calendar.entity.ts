import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ShiftEntity } from '../shift/shift.entity';

@Entity('shift_calendar')
@Index(['shiftId', 'workingDate'], { unique: true })
export class ShiftCalendarEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  shiftId: string;

  @ManyToOne(() => ShiftEntity, (shift) => shift.calendars, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'shiftId' })
  shift?: ShiftEntity;

  @ApiProperty({ example: '2026-08-10' })
  @Index()
  @Column({ type: 'date' })
  workingDate: string;

  @ApiProperty({ example: 480, description: 'Available capacity in minutes' })
  @Column({ type: 'int' })
  capacityMinutes: number;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 500, nullable: true })
  note?: string | null;
}
