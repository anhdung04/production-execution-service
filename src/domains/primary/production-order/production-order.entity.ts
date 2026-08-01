import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { NSProduction } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { BatchEntity } from '../batch/batch.entity';
import { ItemEntity } from '../item/item.entity';
import { OrderMaterialEntity } from '../order-material/order-material.entity';
import { RecipeEntity } from '../recipe/recipe.entity';

@Entity('production_order')
export class ProductionOrderEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'PO-2026-0001' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  orderNo: string;

  @ApiProperty({
    enum: NSProduction.EOrderStatus,
    default: NSProduction.EOrderStatus.DRAFT,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSProduction.EOrderStatus.DRAFT,
  })
  status: NSProduction.EOrderStatus;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  itemId: string;

  @ManyToOne(() => ItemEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'itemId' })
  item?: ItemEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  recipeId: string;

  @ManyToOne(() => RecipeEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'recipeId' })
  recipe?: RecipeEntity;

  @ApiProperty({ example: 'RCP-BREAD' })
  @Column({ type: 'varchar', length: 64 })
  recipeCode: string;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int' })
  recipeVersion: number;

  @ApiProperty({ example: 100 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  plannedQty: number;

  @ApiProperty({ example: 'PCS' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiPropertyOptional({ example: 'LOT-2026-001' })
  @Column({ type: 'varchar', length: 64, nullable: true })
  finishedLotNumber?: string | null;

  @ApiPropertyOptional({ example: 'LINE-01' })
  @Column({ type: 'varchar', length: 64, nullable: true })
  lineCode?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  plannedStartAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  plannedEndAt?: Date | null;

  @ApiProperty({ default: false })
  @Column({ type: 'boolean', default: false })
  isFrozen: boolean;

  @ApiProperty({
    enum: NSProduction.EDispatchStatus,
    default: NSProduction.EDispatchStatus.PENDING,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSProduction.EDispatchStatus.PENDING,
  })
  scadaDispatchStatus: NSProduction.EDispatchStatus;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  releasedAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  completedAt?: Date | null;

  @OneToMany(() => OrderMaterialEntity, (material) => material.productionOrder)
  materials?: OrderMaterialEntity[];

  @OneToMany(() => BatchEntity, (batch) => batch.productionOrder)
  batches?: BatchEntity[];
}
