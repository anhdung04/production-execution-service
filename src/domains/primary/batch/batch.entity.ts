import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { NSProduction } from '~/common/enums';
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

  @ApiProperty({ example: 'PCS' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;
}
