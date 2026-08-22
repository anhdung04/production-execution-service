import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { BatchEntity } from '../batch/batch.entity';
import { InventoryLotEntity } from '../inventory-lot/inventory-lot.entity';
import { ItemEntity } from '../item/item.entity';
import { MaterialTransactionEntity } from '../material-transaction/material-transaction.entity';
import { OrderMaterialEntity } from '../order-material/order-material.entity';
import { ProductionOrderEntity } from '../production-order/production-order.entity';

@Entity('batch_material_lot')
@Index(['batchId', 'orderMaterialId', 'lotNumber'], { unique: true })
export class BatchMaterialLotEntity extends PrimaryBaseEntity {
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

  @ApiProperty({ example: 'LOT-FLOUR-001' })
  @Column({ type: 'varchar', length: 64 })
  lotNumber: string;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  inventoryLotId?: string | null;

  @ManyToOne(() => InventoryLotEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'inventoryLotId' })
  inventoryLot?: InventoryLotEntity | null;

  @ApiProperty({ example: 12.5 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  qty: number;

  @ApiProperty({ example: 'G' })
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
}
