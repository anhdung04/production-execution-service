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
import { ItemEntity } from '../item/item.entity';
import { MaterialTransactionEntity } from '../material-transaction/material-transaction.entity';
import { OrderMaterialEntity } from '../order-material/order-material.entity';
import { ProductionOrderEntity } from '../production-order/production-order.entity';

@Entity('finished_good_lot')
@Index(['batchId'], { unique: true })
export class FinishedGoodLotEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  productionOrderId: string;

  @ManyToOne(() => ProductionOrderEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productionOrderId' })
  productionOrder?: ProductionOrderEntity;

  @ApiProperty()
  @Column({ type: 'uuid' })
  batchId: string;

  @ManyToOne(() => BatchEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'batchId' })
  batch?: BatchEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  orderMaterialId: string;

  @ManyToOne(() => OrderMaterialEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderMaterialId' })
  orderMaterial?: OrderMaterialEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  itemId: string;

  @ManyToOne(() => ItemEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'itemId' })
  item?: ItemEntity;

  @ApiProperty({ example: 'FG-BREAD' })
  @Column({ type: 'varchar', length: 64 })
  itemCode: string;

  @ApiProperty({ example: 'PO-001-BATCH-001' })
  @Index()
  @Column({ type: 'varchar', length: 64 })
  lotNumber: string;

  @ApiProperty({ example: 40 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  qty: number;

  @ApiProperty({ example: 'PCS' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  materialTransactionId?: string | null;

  @ManyToOne(() => MaterialTransactionEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'materialTransactionId' })
  materialTransaction?: MaterialTransactionEntity | null;

  @ApiProperty()
  @Column({ type: 'timestamptz' })
  producedAt: Date;

  @ApiProperty({
    enum: NSQuality.EQcStatus,
    default: NSQuality.EQcStatus.QC_PENDING,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSQuality.EQcStatus.QC_PENDING,
  })
  qcStatus: NSQuality.EQcStatus;
}
