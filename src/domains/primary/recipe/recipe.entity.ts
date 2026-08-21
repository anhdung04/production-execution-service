import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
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
import { RecipeHeaderEntity } from '../recipe-header/recipe-header.entity';
import { RecipeLineEntity } from '../recipe-line/recipe-line.entity';
import { RecipeOperationEntity } from '../recipe-operation/recipe-operation.entity';
import { RecipeOutputEntity } from '../recipe-output/recipe-output.entity';

@Entity('recipe')
@Index(['code', 'versionNo'], { unique: true })
@Index(['recipeHeaderId', 'versionNo'], { unique: true })
export class RecipeEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  recipeHeaderId: string;

  @ManyToOne(() => RecipeHeaderEntity, (header) => header.versions, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'recipeHeaderId' })
  header?: RecipeHeaderEntity;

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
  @Exclude({ toPlainOnly: true })
  @Column({ name: 'version', type: 'int', default: 1 })
  versionNo: number;

  /** @deprecated Use versionNo internally. Kept for response/caller compatibility. */
  @ApiProperty({ name: 'version', example: 1 })
  @Expose({ name: 'version' })
  get version(): number {
    return this.versionNo;
  }

  @Column({ type: 'varchar', length: 64 })
  contentHash: string;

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

  @Exclude({ toPlainOnly: true })
  @Column({ type: 'varchar', length: 128, nullable: true })
  approvedBy?: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  approvedAt?: Date | null;

  @Exclude({ toPlainOnly: true })
  @Column({ type: 'varchar', length: 128, nullable: true })
  activatedBy?: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  activatedAt?: Date | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  derivedFromVersionId?: string | null;

  @ManyToOne(() => RecipeEntity, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'derivedFromVersionId' })
  derivedFromVersion?: RecipeEntity | null;

  @OneToMany(() => RecipeLineEntity, (line) => line.recipe)
  lines?: RecipeLineEntity[];

  @OneToMany(() => RecipeOperationEntity, (operation) => operation.recipe)
  operations?: RecipeOperationEntity[];

  @OneToMany(() => RecipeOutputEntity, (output) => output.recipe)
  outputs?: RecipeOutputEntity[];
}
