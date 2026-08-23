import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { NSQuality } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { BatchEntity } from '../batch/batch.entity';
import { FinishedGoodLotEntity } from '../finished-good-lot/finished-good-lot.entity';
import { QualityInspectionEntity } from '../quality-inspection/quality-inspection.entity';

@Entity('quality_hold')
export class QualityHoldEntity extends PrimaryBaseEntity {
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
  finishedGoodLotId?: string | null;

  @ManyToOne(() => FinishedGoodLotEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'finishedGoodLotId' })
  finishedGoodLot?: FinishedGoodLotEntity | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  inspectionId?: string | null;

  @ManyToOne(() => QualityInspectionEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'inspectionId' })
  inspection?: QualityInspectionEntity | null;

  @ApiProperty({
    enum: NSQuality.EHoldStatus,
    default: NSQuality.EHoldStatus.ACTIVE,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSQuality.EHoldStatus.ACTIVE,
  })
  status: NSQuality.EHoldStatus;

  @ApiProperty()
  @Column({ type: 'text' })
  reason: string;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  releasedAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  releaseNote?: string | null;
}
