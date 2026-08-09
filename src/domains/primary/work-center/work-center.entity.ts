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
import { ProductionLineEntity } from '../production-line/production-line.entity';
import { ShiftEntity } from '../shift/shift.entity';

@Entity('work_center')
@Index(['productionLineId', 'code'], { unique: true })
export class WorkCenterEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  productionLineId: string;

  @ManyToOne(() => ProductionLineEntity, (line) => line.workCenters, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'productionLineId' })
  productionLine?: ProductionLineEntity;

  @ApiProperty({ example: 'WC-MIX-01' })
  @Column({ type: 'varchar', length: 64 })
  code: string;

  @ApiProperty({ example: 'Mixer 01' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ default: true })
  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => ShiftEntity, (shift) => shift.workCenter)
  shifts?: ShiftEntity[];
}
