import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { BatchMaterialLotEntity } from '../batch-material-lot/batch-material-lot.entity';
import { FinishedGoodLotEntity } from '../finished-good-lot/finished-good-lot.entity';
import { ItemEntity } from '../item/item.entity';

@Entity('lot_genealogy')
@Index(['finishedGoodLotId', 'batchMaterialLotId'], { unique: true })
export class LotGenealogyEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  finishedGoodLotId: string;

  @ManyToOne(() => FinishedGoodLotEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'finishedGoodLotId' })
  finishedGoodLot?: FinishedGoodLotEntity;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  batchMaterialLotId: string;

  @ManyToOne(() => BatchMaterialLotEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'batchMaterialLotId' })
  batchMaterialLot?: BatchMaterialLotEntity;

  @ApiProperty({ example: 'LOT-FLOUR-001' })
  @Index()
  @Column({ type: 'varchar', length: 64 })
  inputLotNumber: string;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  inputItemId: string;

  @ManyToOne(() => ItemEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'inputItemId' })
  inputItem?: ItemEntity;

  @ApiProperty({ example: 'RM-FLOUR' })
  @Column({ type: 'varchar', length: 64 })
  inputItemCode: string;

  @ApiProperty({ example: 'PO-001-BATCH-001' })
  @Index()
  @Column({ type: 'varchar', length: 64 })
  outputLotNumber: string;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  outputItemId: string;

  @ManyToOne(() => ItemEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'outputItemId' })
  outputItem?: ItemEntity;

  @ApiProperty({ example: 12.5 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  qty: number;

  @ApiProperty({ example: 'G' })
  @Column({ type: 'varchar', length: 32 })
  uom: string;
}
