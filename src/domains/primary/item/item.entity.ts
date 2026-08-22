import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  OneToMany,
} from 'typeorm';
import { NSItem } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { RecipeEntity } from '../recipe/recipe.entity';
import { RecipeLineEntity } from '../recipe-line/recipe-line.entity';
import { UomConversionEntity } from '../uom-conversion/uom-conversion.entity';

@Entity('item')
export class ItemEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'RM-001' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  code: string;

  @ApiProperty({ example: 'Raw Material A' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ enum: NSItem.EType })
  @Index()
  @Column({ type: 'varchar', length: 32 })
  type: NSItem.EType;

  @ApiProperty({
    description: 'When true, consumption/completion requires a lot number',
    default: false,
  })
  @Column({ type: 'boolean', default: false })
  lotControlled: boolean;

  @ApiProperty({ example: 'KG', description: 'Base unit of measure' })
  @Column({ type: 'varchar', length: 32 })
  baseUom: string;

  @ApiProperty({ enum: NSItem.EStatus, default: NSItem.EStatus.ACTIVE })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSItem.EStatus.ACTIVE,
  })
  status: NSItem.EStatus;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @OneToMany(() => UomConversionEntity, (conv) => conv.item)
  uomConversions?: UomConversionEntity[];

  @OneToMany(() => RecipeEntity, (recipe) => recipe.outputItem)
  recipesAsOutput?: RecipeEntity[];

  @OneToMany(() => RecipeLineEntity, (line) => line.componentItem)
  recipeLinesAsComponent?: RecipeLineEntity[];
}
