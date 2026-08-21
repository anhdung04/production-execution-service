import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { NSMaterial } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { InventoryLotEntity } from '../inventory-lot/inventory-lot.entity';
import { MaterialRequestEntity } from '../material-request/material-request.entity';
import { MaterialRequestLineEntity } from '../material-request-line/material-request-line.entity';
import { OrderMaterialEntity } from '../order-material/order-material.entity';

@Entity('material_allocation')
export class MaterialAllocationEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  materialRequestId: string;

  @ManyToOne(() => MaterialRequestEntity, (request) => request.allocations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'materialRequestId' })
  materialRequest?: MaterialRequestEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  materialRequestLineId: string;

  @ManyToOne(
    () => MaterialRequestLineEntity,
    (line) => line.allocations,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'materialRequestLineId' })
  materialRequestLine?: MaterialRequestLineEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  orderMaterialId: string;

  @ManyToOne(() => OrderMaterialEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'orderMaterialId' })
  orderMaterial?: OrderMaterialEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  inventoryLotId: string;

  @ManyToOne(() => InventoryLotEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'inventoryLotId' })
  inventoryLot?: InventoryLotEntity;

  @ApiProperty({ example: 'LOT-FLOUR-001' })
  @Column({ type: 'varchar', length: 64 })
  lotNumber: string;

  @ApiProperty({ example: 100 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  qty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  returnedQty: number;

  @ApiProperty({ example: 'G' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiProperty({
    enum: NSMaterial.EMaterialAllocationStatus,
    default: NSMaterial.EMaterialAllocationStatus.RESERVED,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSMaterial.EMaterialAllocationStatus.RESERVED,
  })
  status: NSMaterial.EMaterialAllocationStatus;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  issuedAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  cancelledAt?: Date | null;
}
