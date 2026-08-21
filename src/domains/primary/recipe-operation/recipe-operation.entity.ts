import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { PrimaryBaseEntity } from '../primary-base.entity';
import { RecipeOperationMaterialEntity } from '../recipe-operation-material/recipe-operation-material.entity';
import { RecipeOperationResourceEntity } from '../recipe-operation-resource/recipe-operation-resource.entity';
import { RecipeOutputEntity } from '../recipe-output/recipe-output.entity';
import { RecipeEntity } from '../recipe/recipe.entity';
import { WorkCenterEntity } from '../work-center/work-center.entity';

@Entity('recipe_operation')
@Index(['recipeId', 'sequenceNo'], { unique: true })
@Index(['recipeId', 'operationCode'], { unique: true })
export class RecipeOperationEntity extends PrimaryBaseEntity {
  @Index()
  @Column({ type: 'uuid' })
  recipeId: string;

  @ManyToOne(() => RecipeEntity, (recipe) => recipe.operations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipeId' })
  recipe?: RecipeEntity;

  @ApiProperty()
  @Column({ type: 'int' })
  sequenceNo: number;

  @ApiProperty()
  @Column({ type: 'varchar', length: 64 })
  operationCode: string;

  @ApiProperty()
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  workCenterId?: string | null;

  @ManyToOne(() => WorkCenterEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'workCenterId' })
  workCenter?: WorkCenterEntity | null;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  standardSetupMinutes: number;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  standardRunMinutes: number;

  @OneToMany(() => RecipeOperationMaterialEntity, (material) => material.recipeOperation)
  materials?: RecipeOperationMaterialEntity[];

  @OneToMany(() => RecipeOperationResourceEntity, (resource) => resource.recipeOperation)
  resources?: RecipeOperationResourceEntity[];

  @OneToMany(() => RecipeOutputEntity, (output) => output.recipeOperation)
  outputs?: RecipeOutputEntity[];
}
