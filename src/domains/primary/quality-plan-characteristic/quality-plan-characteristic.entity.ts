import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { QualityPlanEntity } from '../quality-plan/quality-plan.entity';

@Entity('quality_plan_characteristic')
@Index(['qualityPlanId', 'characteristicCode'], { unique: true })
export class QualityPlanCharacteristicEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  qualityPlanId: string;

  @ManyToOne(() => QualityPlanEntity, (plan) => plan.characteristics, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'qualityPlanId' })
  qualityPlan?: QualityPlanEntity;

  @ApiProperty({ example: 'MOISTURE' })
  @Column({ type: 'varchar', length: 64 })
  characteristicCode: string;

  @ApiProperty({ example: 'Moisture content' })
  @Column({ type: 'varchar', length: 128 })
  name: string;

  @ApiPropertyOptional({ example: 10 })
  @Column({ type: 'decimal', precision: 18, scale: 6, nullable: true })
  specMin?: number | null;

  @ApiPropertyOptional({ example: 14 })
  @Column({ type: 'decimal', precision: 18, scale: 6, nullable: true })
  specMax?: number | null;

  @ApiPropertyOptional({ example: '%' })
  @Column({ type: 'varchar', length: 32, nullable: true })
  uom?: string | null;

  @ApiProperty({ default: true })
  @Column({ type: 'boolean', default: true })
  isRequired: boolean;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int', default: 1 })
  sortOrder: number;
}
