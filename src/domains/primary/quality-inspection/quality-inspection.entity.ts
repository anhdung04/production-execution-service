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
import { BatchEntity } from '../batch/batch.entity';
import { QualityInspectionResultEntity } from '../quality-inspection-result/quality-inspection-result.entity';
import { QualityPlanEntity } from '../quality-plan/quality-plan.entity';

@Entity('quality_inspection')
export class QualityInspectionEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'QI-20260823-ABCD1234' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  inspectionNo: string;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  batchId: string;

  @ManyToOne(() => BatchEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'batchId' })
  batch?: BatchEntity;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  qualityPlanId?: string | null;

  @ManyToOne(() => QualityPlanEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'qualityPlanId' })
  qualityPlan?: QualityPlanEntity | null;

  @ApiProperty({
    enum: NSQuality.EInspectionStatus,
    default: NSQuality.EInspectionStatus.DRAFT,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSQuality.EInspectionStatus.DRAFT,
  })
  status: NSQuality.EInspectionStatus;

  @ApiPropertyOptional({ enum: NSQuality.EInspectionResult })
  @Column({ type: 'varchar', length: 32, nullable: true })
  result?: NSQuality.EInspectionResult | null;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  note?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  startedAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  completedAt?: Date | null;

  @OneToMany(
    () => QualityInspectionResultEntity,
    (result) => result.inspection,
  )
  results?: QualityInspectionResultEntity[];
}
