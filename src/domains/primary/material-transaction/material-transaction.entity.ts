import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { NSProduction, NSErp } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { BatchEntity } from '../batch/batch.entity';
import { ItemEntity } from '../item/item.entity';
import { OrderMaterialEntity } from '../order-material/order-material.entity';
import { ProductionOrderEntity } from '../production-order/production-order.entity';

@Entity('material_transaction')
@Index(['externalId', 'orderMaterialId'], { unique: true })
@Index(['externalId'])
@Index(['productionOrderId', 'createdDate'])
@Index(['batchId', 'transactionType'])
export class MaterialTransactionEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  productionOrderId: string;

  @ManyToOne(() => ProductionOrderEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productionOrderId' })
  productionOrder?: ProductionOrderEntity;

  @ApiProperty()
  @Index()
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

  @ApiProperty({ example: 'RM-FLOUR' })
  @Column({ type: 'varchar', length: 64 })
  itemCode: string;

  @ApiProperty({ enum: NSProduction.ETransactionType })
  @Index()
  @Column({ type: 'varchar', length: 64 })
  transactionType: NSProduction.ETransactionType;

  @ApiProperty({ example: 12.5 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  qty: number;

  @ApiProperty({ example: 'KG' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiPropertyOptional({ example: 'L1' })
  @Column({ type: 'varchar', length: 64, nullable: true })
  lotNumber?: string | null;

  @ApiProperty({
    example: 'scada-evt-123',
    description: 'Idempotency key from SCADA / shop floor',
  })
  @Column({ type: 'varchar', length: 128 })
  externalId: string;

  @ApiProperty()
  @Column({ type: 'timestamptz' })
  consumedAt: Date;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 64, nullable: true })
  operatorId?: string | null;

  @ApiProperty({
    enum: NSErp.EMaterialTransactionExportStatus,
    default: NSErp.EMaterialTransactionExportStatus.PENDING,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSErp.EMaterialTransactionExportStatus.PENDING,
  })
  exportStatus: NSErp.EMaterialTransactionExportStatus;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  exportedAt?: Date | null;

  @ApiPropertyOptional({ description: 'ERP inventory posting document reference' })
  @Column({ type: 'varchar', length: 128, nullable: true })
  erpDocumentRef?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  erpAckAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  exportError?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  erpReconciledAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  erpReconcileNote?: string | null;
}
