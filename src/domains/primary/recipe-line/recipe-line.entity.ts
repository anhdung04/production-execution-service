import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ItemEntity } from '../item/item.entity';
import { RecipeEntity } from '../recipe/recipe.entity';

@Entity('recipe_line')
@Index(['recipeId', 'lineNo'], { unique: true })
export class RecipeLineEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  recipeId: string;

  @ManyToOne(() => RecipeEntity, (recipe) => recipe.lines, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'recipeId' })
  recipe?: RecipeEntity;

  @ApiProperty({ example: 10 })
  @Column({ type: 'int' })
  lineNo: number;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  componentItemId: string;

  @ManyToOne(() => ItemEntity, (item) => item.recipeLinesAsComponent, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'componentItemId' })
  componentItem?: ItemEntity;

  @ApiProperty({ example: 2.5 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  qty: number;

  @ApiProperty({ example: 'KG' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiPropertyOptional({
    example: 0,
    description: 'Scrap percent (0–100)',
  })
  @Column({
    type: 'decimal',
    precision: 8,
    scale: 4,
    default: 0,
    nullable: true,
  })
  scrapPercent?: number | null;
}
