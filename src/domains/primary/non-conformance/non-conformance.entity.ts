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
import { QualityInspectionEntity } from '../quality-inspection/quality-inspection.entity';

@Entity('non_conformance')
export class NonConformanceEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'NC-20260823-ABCD1234' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  ncNo: string;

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
  inspectionId?: string | null;

  @ManyToOne(() => QualityInspectionEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'inspectionId' })
  inspection?: QualityInspectionEntity | null;

  @ApiProperty({ example: 5 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  qty: number;

  @ApiProperty({ example: 'PCS' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiProperty()
  @Column({ type: 'text' })
  reason: string;

  @ApiProperty({
    enum: NSQuality.EDisposition,
    default: NSQuality.EDisposition.PENDING,
  })
  @Column({
    type: 'varchar',
    length: 32,
    default: NSQuality.EDisposition.PENDING,
  })
  disposition: NSQuality.EDisposition;

  @ApiProperty({
    enum: NSQuality.EDispositionStatus,
    default: NSQuality.EDispositionStatus.PENDING,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSQuality.EDispositionStatus.PENDING,
  })
  dispositionStatus: NSQuality.EDispositionStatus;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  dispositionNote?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  dispositionAt?: Date | null;
}
