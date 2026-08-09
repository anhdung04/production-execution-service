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
import { FactoryEntity } from '../factory/factory.entity';
import { WorkCenterEntity } from '../work-center/work-center.entity';

@Entity('production_line')
@Index(['factoryId', 'code'], { unique: true })
export class ProductionLineEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  factoryId: string;

  @ManyToOne(() => FactoryEntity, (factory) => factory.productionLines, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'factoryId' })
  factory?: FactoryEntity;

  @ApiProperty({ example: 'LINE-01' })
  @Column({ type: 'varchar', length: 64 })
  code: string;

  @ApiProperty({ example: 'Packing Line 01' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ default: true })
  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => WorkCenterEntity, (workCenter) => workCenter.productionLine)
  workCenters?: WorkCenterEntity[];
}
