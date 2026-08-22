import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index } from 'typeorm';
import { NSMaterial } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';

@Entity('inventory_lot')
@Index(['itemId', 'lotNumber', 'locationCode'], { unique: true })
export class InventoryLotEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  itemId: string;

  @ApiProperty({ example: 'RM-FLOUR' })
  @Index()
  @Column({ type: 'varchar', length: 64 })
  itemCode: string;

  @ApiProperty({ example: 'LOT-FLOUR-001' })
  @Column({ type: 'varchar', length: 64 })
  lotNumber: string;

  @ApiProperty({ example: 1000, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  qtyOnHand: number;

  @ApiProperty({ example: 0, default: 0 })
  @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
  qtyReserved: number;

  @ApiProperty({ example: 'G' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;

  @ApiPropertyOptional({ example: 'WH-01', default: '' })
  @Column({ type: 'varchar', length: 64, default: '' })
  locationCode: string;

  @ApiPropertyOptional({ example: '2026-12-31T00:00:00.000Z' })
  @Column({ type: 'timestamptz', nullable: true })
  expiryDate?: Date | null;

  @ApiProperty({
    enum: NSMaterial.EInventoryLotStatus,
    default: NSMaterial.EInventoryLotStatus.AVAILABLE,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSMaterial.EInventoryLotStatus.AVAILABLE,
  })
  status: NSMaterial.EInventoryLotStatus;

  @ApiProperty({ default: true })
  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
