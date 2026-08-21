import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { NSProduction } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ItemEntity } from '../item/item.entity';
import { ProductionOrderOperationEntity } from '../production-order-operation/production-order-operation.entity';
import { ProductionOrderEntity } from '../production-order/production-order.entity';

@Entity('order_material')
@Index(['productionOrderId', 'lineNo'], { unique: true })
export class OrderMaterialEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  productionOrderId: string;

  @ManyToOne(() => ProductionOrderEntity, (order) => order.materials, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productionOrderId' })
  productionOrder?: ProductionOrderEntity;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  productionOrderOperationId?: string | null;

  @ManyToOne(
    () => ProductionOrderOperationEntity,
    (operation) => operation.materials,
    { nullable: true, onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'productionOrderOperationId' })
  productionOrderOperation?: ProductionOrderOperationEntity | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  sourceRecipeOperationMaterialId?: string | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  sourceRecipeOutputId?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 64, nullable: true })
  operationCode?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'int', nullable: true })
  operationSequenceNo?: number | null;

  @ApiPropertyOptional()
  @Column({ type: 'int', nullable: true })
  sourceLineNo?: number | null;

  @ApiProperty({ default: 0 })
  @Column({ type: 'decimal', precision: 8, scale: 4, default: 0 })
  scrapPercent: number;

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

  @ApiProperty({ example: 'Wheat Flour' })
  @Column({ type: 'varchar', length: 255 })
  itemName: string;

  @ApiProperty({ enum: NSProduction.ELineType })
  @Column({ type: 'varchar', length: 32 })
  lineType: NSProduction.ELineType;

  @ApiProperty({ example: 50 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  planQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  actualQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  requestedQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  allocatedQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  issuedQty: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  returnedQty: number;

  @ApiProperty({ example: 'G' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiProperty({ example: 10 })
  @Column({ type: 'int' })
  lineNo: number;
}
