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
import { FactoryEntity } from '../factory/factory.entity';
import { ItemEntity } from '../item/item.entity';
import { OrderMaterialEntity } from '../order-material/order-material.entity';
import { ProductionLineEntity } from '../production-line/production-line.entity';
import { ProductionOrderOperationEntity } from '../production-order-operation/production-order-operation.entity';
import { ProductionOrderResourceEntity } from '../production-order-resource/production-order-resource.entity';
import { RecipeEntity } from '../recipe/recipe.entity';
import { ShiftEntity } from '../shift/shift.entity';
import { SiteEntity } from '../site/site.entity';
import { WorkCenterEntity } from '../work-center/work-center.entity';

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

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  recipeHeaderId: string;

  @ApiProperty({ example: 'RCP-BREAD' })
  @Column({ type: 'varchar', length: 64 })
  recipeCode: string;

  @ApiProperty({ example: 1 })
  @Column({ type: 'int' })
  recipeVersion: number;

  @ApiProperty()
  @Column({ type: 'varchar', length: 64 })
  recipeContentHash: string;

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
  @Index()
  @Column({ type: 'uuid', nullable: true })
  siteId?: string | null;

  @ManyToOne(() => SiteEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'siteId' })
  site?: SiteEntity | null;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 64, nullable: true })
  siteCode?: string | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  factoryId?: string | null;

  @ManyToOne(() => FactoryEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'factoryId' })
  factory?: FactoryEntity | null;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 64, nullable: true })
  factoryCode?: string | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  productionLineId?: string | null;

  @ManyToOne(() => ProductionLineEntity, {
    onDelete: 'RESTRICT',
    nullable: true,
  })
  @JoinColumn({ name: 'productionLineId' })
  productionLine?: ProductionLineEntity | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  workCenterId?: string | null;

  @ManyToOne(() => WorkCenterEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'workCenterId' })
  workCenter?: WorkCenterEntity | null;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 64, nullable: true })
  workCenterCode?: string | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  shiftId?: string | null;

  @ManyToOne(() => ShiftEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'shiftId' })
  shift?: ShiftEntity | null;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 64, nullable: true })
  shiftCode?: string | null;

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

  @OneToMany(
    () => ProductionOrderOperationEntity,
    (operation) => operation.productionOrder,
  )
  operations?: ProductionOrderOperationEntity[];

  @OneToMany(
    () => ProductionOrderResourceEntity,
    (resource) => resource.productionOrder,
  )
  resources?: ProductionOrderResourceEntity[];

  @OneToMany(() => BatchEntity, (batch) => batch.productionOrder)
  batches?: BatchEntity[];
}
