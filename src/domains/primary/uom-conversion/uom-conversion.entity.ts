import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ItemEntity } from '../item/item.entity';

@Entity('uom_conversion')
@Index(['itemId', 'fromUom', 'toUom'], { unique: true })
export class UomConversionEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  itemId: string;

  @ManyToOne(() => ItemEntity, (item) => item.uomConversions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'itemId' })
  item?: ItemEntity;

  @ApiProperty({ example: 'KG' })
  @Column({ type: 'varchar', length: 32 })
  fromUom: string;

  @ApiProperty({ example: 'G' })
  @Column({ type: 'varchar', length: 32 })
  toUom: string;

  @ApiProperty({
    example: 1000,
    description: '1 fromUom = factor toUom',
  })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  factor: number;
}
