import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { NSRecipe } from '~/common/enums';
import { PrimaryBaseEntity } from '../primary-base.entity';
import { RecipeOperationResourceEntity } from '../recipe-operation-resource/recipe-operation-resource.entity';
import { WorkCenterEntity } from '../work-center/work-center.entity';

@Entity('resource')
export class ResourceEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  code: string;

  @ApiProperty()
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ enum: NSRecipe.EResourceType })
  @Index()
  @Column({ type: 'varchar', length: 32 })
  type: NSRecipe.EResourceType;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  workCenterId?: string | null;

  @ManyToOne(() => WorkCenterEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'workCenterId' })
  workCenter?: WorkCenterEntity | null;

  @ApiProperty()
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiProperty({ default: true })
  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => RecipeOperationResourceEntity, (usage) => usage.resource)
  operationUsages?: RecipeOperationResourceEntity[];
}
