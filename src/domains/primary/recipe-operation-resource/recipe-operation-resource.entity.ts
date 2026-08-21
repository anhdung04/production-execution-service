import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { PrimaryBaseEntity } from '../primary-base.entity';
import { RecipeOperationEntity } from '../recipe-operation/recipe-operation.entity';
import { ResourceEntity } from '../resource/resource.entity';

@Entity('recipe_operation_resource')
@Index(['recipeOperationId', 'lineNo'], { unique: true })
export class RecipeOperationResourceEntity extends PrimaryBaseEntity {
  @Index()
  @Column({ type: 'uuid' })
  recipeOperationId: string;

  @ManyToOne(() => RecipeOperationEntity, (operation) => operation.resources, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipeOperationId' })
  recipeOperation?: RecipeOperationEntity;

  @Column({ type: 'int' })
  lineNo: number;

  @Index()
  @Column({ type: 'uuid' })
  resourceId: string;

  @ManyToOne(() => ResourceEntity, (resource) => resource.operationUsages, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'resourceId' })
  resource?: ResourceEntity;

  @Column({ type: 'decimal', precision: 18, scale: 6 })
  requiredQty: number;

  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  setupMinutes: number;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  runMinutes: number;
}
