import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { NSRecipe } from '~/common/enums';
import { ItemEntity } from '../item/item.entity';
import { PrimaryBaseEntity } from '../primary-base.entity';
import { RecipeOperationEntity } from '../recipe-operation/recipe-operation.entity';
import { RecipeEntity } from '../recipe/recipe.entity';

@Entity('recipe_output')
@Index(['recipeId', 'lineNo'], { unique: true })
export class RecipeOutputEntity extends PrimaryBaseEntity {
  @Index()
  @Column({ type: 'uuid' })
  recipeId: string;

  @ManyToOne(() => RecipeEntity, (recipe) => recipe.outputs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipeId' })
  recipe?: RecipeEntity;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  recipeOperationId?: string | null;

  @ManyToOne(() => RecipeOperationEntity, (operation) => operation.outputs, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'recipeOperationId' })
  recipeOperation?: RecipeOperationEntity | null;

  @Column({ type: 'int' })
  lineNo: number;

  @Index()
  @Column({ type: 'uuid' })
  itemId: string;

  @ManyToOne(() => ItemEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'itemId' })
  item?: ItemEntity;

  @Column({ type: 'varchar', length: 32 })
  type: NSRecipe.EOutputType;

  @Column({ type: 'decimal', precision: 18, scale: 6 })
  qty: number;

  @Column({ type: 'varchar', length: 32 })
  uom: string;
}
