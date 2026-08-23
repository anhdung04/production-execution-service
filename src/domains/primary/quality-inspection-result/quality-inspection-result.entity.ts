import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { QualityInspectionEntity } from '../quality-inspection/quality-inspection.entity';

@Entity('quality_inspection_result')
@Index(['inspectionId', 'characteristicCode'], { unique: true })
export class QualityInspectionResultEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  inspectionId: string;

  @ManyToOne(() => QualityInspectionEntity, (inspection) => inspection.results, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'inspectionId' })
  inspection?: QualityInspectionEntity;

  @ApiProperty({ example: 'MOISTURE' })
  @Column({ type: 'varchar', length: 64 })
  characteristicCode: string;

  @ApiProperty({ example: 'Moisture content' })
  @Column({ type: 'varchar', length: 128 })
  name: string;

  @ApiPropertyOptional()
  @Column({ type: 'decimal', precision: 18, scale: 6, nullable: true })
  specMin?: number | null;

  @ApiPropertyOptional()
  @Column({ type: 'decimal', precision: 18, scale: 6, nullable: true })
  specMax?: number | null;

  @ApiProperty({ example: 12.5 })
  @Column({ type: 'decimal', precision: 18, scale: 6 })
  measuredValue: number;

  @ApiPropertyOptional({ example: '%' })
  @Column({ type: 'varchar', length: 32, nullable: true })
  uom?: string | null;

  @ApiProperty({ example: true })
  @Column({ type: 'boolean' })
  passFail: boolean;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  note?: string | null;
}
