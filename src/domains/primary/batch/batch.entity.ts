import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { NSProduction, NSQuality } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ProductionOrderEntity } from '../production-order/production-order.entity';

@Entity('batch')
@Index(['productionOrderId', 'batchNumber'], { unique: true })
export class BatchEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  productionOrderId: string;

  @ManyToOne(() => ProductionOrderEntity, (order) => order.batches, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productionOrderId' })
  productionOrder?: ProductionOrderEntity;

  @ApiProperty({ example: 'BATCH-001' })
  @Column({ type: 'varchar', length: 64 })
  batchNumber: string;

  @ApiProperty({
    enum: NSProduction.EBatchStatus,
    default: NSProduction.EBatchStatus.PLANNED,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSProduction.EBatchStatus.PLANNED,
  })
  status: NSProduction.EBatchStatus;

  @ApiProperty({ example: 100 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  planQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  actualQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  goodQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  rejectQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  scrapQty: number;

  @ApiProperty({ example: 'PCS' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  reconciledAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  reconcileNote?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  closedAt?: Date | null;

  @ApiProperty({
    enum: NSQuality.EQcStatus,
    default: NSQuality.EQcStatus.NONE,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSQuality.EQcStatus.NONE,
  })
  qcStatus: NSQuality.EQcStatus;
}
