import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { NSRecipe } from '~/common/enums';
import { ItemEntity } from '../item/item.entity';
import { PrimaryBaseEntity } from '../primary-base.entity';
import { RecipeOperationEntity } from '../recipe-operation/recipe-operation.entity';

@Entity('recipe_operation_material')
@Index(['recipeOperationId', 'lineNo'], { unique: true })
export class RecipeOperationMaterialEntity extends PrimaryBaseEntity {
  @Index()
  @Column({ type: 'uuid' })
  recipeOperationId: string;

  @ManyToOne(() => RecipeOperationEntity, (operation) => operation.materials, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipeOperationId' })
  recipeOperation?: RecipeOperationEntity;

  @Column({ type: 'int' })
  lineNo: number;

  @Index()
  @Column({ type: 'uuid' })
  itemId: string;

  @ManyToOne(() => ItemEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'itemId' })
  item?: ItemEntity;

  @Column({ type: 'varchar', length: 16, default: NSRecipe.EMaterialLineType.ING })
  lineType: NSRecipe.EMaterialLineType;

  @Column({ type: 'decimal', precision: 18, scale: 6 })
  qty: number;

  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @Column({ type: 'decimal', precision: 8, scale: 4, default: 0 })
  scrapPercent: number;
}
