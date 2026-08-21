import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { PrimaryBaseEntity } from '../primary-base.entity';
import { ProductionOrderEntity } from '../production-order/production-order.entity';
import { ProductionOrderResourceEntity } from '../production-order-resource/production-order-resource.entity';
import { WorkCenterEntity } from '../work-center/work-center.entity';
import { OrderMaterialEntity } from '../order-material/order-material.entity';

@Entity('production_order_operation')
@Index(['productionOrderId', 'sequenceNo'], { unique: true })
@Index(['productionOrderId', 'operationCode'], { unique: true })
export class ProductionOrderOperationEntity extends PrimaryBaseEntity {
  @Index()
  @Column({ type: 'uuid' })
  productionOrderId: string;

  @ManyToOne(() => ProductionOrderEntity, (order) => order.operations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productionOrderId' })
  productionOrder?: ProductionOrderEntity;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  sourceRecipeOperationId?: string | null;

  @Column({ type: 'int' })
  sequenceNo: number;

  @Column({ type: 'varchar', length: 64 })
  operationCode: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  workCenterId?: string | null;

  @ManyToOne(() => WorkCenterEntity, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'workCenterId' })
  workCenter?: WorkCenterEntity | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  workCenterCode?: string | null;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  plannedSetupMinutes: number;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  plannedRunMinutes: number;

  @OneToMany(() => OrderMaterialEntity, (material) => material.productionOrderOperation)
  materials?: OrderMaterialEntity[];

  @OneToMany(
    () => ProductionOrderResourceEntity,
    (resource) => resource.productionOrderOperation,
  )
  resources?: ProductionOrderResourceEntity[];
}
