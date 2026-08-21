import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { NSRecipe } from '~/common/enums';
import { PrimaryBaseEntity } from '../primary-base.entity';
import { ProductionOrderOperationEntity } from '../production-order-operation/production-order-operation.entity';
import { ProductionOrderEntity } from '../production-order/production-order.entity';
import { ResourceEntity } from '../resource/resource.entity';

@Entity('production_order_resource')
@Index(['productionOrderOperationId', 'lineNo'], { unique: true })
export class ProductionOrderResourceEntity extends PrimaryBaseEntity {
  @Index()
  @Column({ type: 'uuid' })
  productionOrderId: string;

  @ManyToOne(() => ProductionOrderEntity, (order) => order.resources, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productionOrderId' })
  productionOrder?: ProductionOrderEntity;

  @Index()
  @Column({ type: 'uuid' })
  productionOrderOperationId: string;

  @ManyToOne(
    () => ProductionOrderOperationEntity,
    (operation) => operation.resources,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'productionOrderOperationId' })
  productionOrderOperation?: ProductionOrderOperationEntity;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  sourceRecipeOperationResourceId?: string | null;

  @Column({ type: 'int' })
  lineNo: number;

  @Index()
  @Column({ type: 'uuid' })
  resourceId: string;

  @ManyToOne(() => ResourceEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'resourceId' })
  resource?: ResourceEntity;

  @Column({ type: 'varchar', length: 64 })
  resourceCode: string;

  @Column({ type: 'varchar', length: 255 })
  resourceName: string;

  @Column({ type: 'varchar', length: 32 })
  resourceType: NSRecipe.EResourceType;

  @Column({ type: 'decimal', precision: 18, scale: 6 })
  planQty: number;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  actualQty: number;

  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  plannedSetupMinutes: number;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  plannedRunMinutes: number;
}
