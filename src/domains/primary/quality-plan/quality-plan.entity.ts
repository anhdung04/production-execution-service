import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { NSQuality } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ItemEntity } from '../item/item.entity';
import { QualityPlanCharacteristicEntity } from '../quality-plan-characteristic/quality-plan-characteristic.entity';

@Entity('quality_plan')
@Index(['itemId', 'planCode', 'versionNo'], { unique: true })
export class QualityPlanEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  itemId: string;

  @ManyToOne(() => ItemEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'itemId' })
  item?: ItemEntity;

  @ApiProperty({ example: 'QP-BREAD' })
  @Column({ type: 'varchar', length: 64 })
  planCode: string;

  @ApiProperty({ example: 'Bread final inspection' })
  @Column({ type: 'varchar', length: 128 })
  name: string;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int', default: 1 })
  versionNo: number;

  @ApiProperty({
    enum: NSQuality.EPlanStatus,
    default: NSQuality.EPlanStatus.DRAFT,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSQuality.EPlanStatus.DRAFT,
  })
  status: NSQuality.EPlanStatus;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @OneToMany(
    () => QualityPlanCharacteristicEntity,
    (characteristic) => characteristic.qualityPlan,
  )
  characteristics?: QualityPlanCharacteristicEntity[];
}
