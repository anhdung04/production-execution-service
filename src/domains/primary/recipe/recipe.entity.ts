import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { NSRecipe } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ItemEntity } from '../item/item.entity';
import { RecipeLineEntity } from '../recipe-line/recipe-line.entity';

@Entity('recipe')
@Index(['code', 'version'], { unique: true })
export class RecipeEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'RCP-FG-001' })
  @Column({ type: 'varchar', length: 64 })
  code: string;

  @ApiProperty({ example: 'Finished Good Recipe A' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  outputItemId: string;

  @ManyToOne(() => ItemEntity, (item) => item.recipesAsOutput, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'outputItemId' })
  outputItem?: ItemEntity;

  @ApiProperty({ example: 1 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 1 })
  outputQty: number;

  @ApiProperty({ example: 'PCS' })
  @Column({ type: 'varchar', length: 32 })
  outputUom: string;

  @ApiProperty({ example: 1, description: 'Recipe version number' })
  @Column({ type: 'int', default: 1 })
  version: number;

  @ApiProperty({ enum: NSRecipe.EStatus, default: NSRecipe.EStatus.DRAFT })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSRecipe.EStatus.DRAFT,
  })
  status: NSRecipe.EStatus;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  effectiveFrom?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  effectiveTo?: Date | null;

  @OneToMany(() => RecipeLineEntity, (line) => line.recipe)
  lines?: RecipeLineEntity[];
}
