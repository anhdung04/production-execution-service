import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { MaterialAllocationEntity } from '../material-allocation/material-allocation.entity';
import { MaterialRequestEntity } from '../material-request/material-request.entity';
import { OrderMaterialEntity } from '../order-material/order-material.entity';

@Entity('material_request_line')
@Index(['materialRequestId', 'orderMaterialId'], { unique: true })
export class MaterialRequestLineEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  materialRequestId: string;

  @ManyToOne(() => MaterialRequestEntity, (request) => request.lines, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'materialRequestId' })
  materialRequest?: MaterialRequestEntity;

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
  itemId: string;

  @ApiProperty({ example: 'RM-FLOUR' })
  @Column({ type: 'varchar', length: 64 })
  itemCode: string;

  @ApiProperty({ example: 'Wheat Flour' })
  @Column({ type: 'varchar', length: 255 })
  itemName: string;

  @ApiProperty({ example: 'G' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiProperty({ example: 100 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  requestQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  allocatedQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  issuedQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  returnedQty: number;

  @OneToMany(
    () => MaterialAllocationEntity,
    (allocation) => allocation.materialRequestLine,
  )
  allocations?: MaterialAllocationEntity[];
}
