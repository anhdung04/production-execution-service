import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { NSMaterial } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ProductionOrderEntity } from '../production-order/production-order.entity';
import { MaterialAllocationEntity } from '../material-allocation/material-allocation.entity';
import { MaterialRequestLineEntity } from '../material-request-line/material-request-line.entity';

@Entity('material_request')
export class MaterialRequestEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'MR-20260821-ABCD1234' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  requestNo: string;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  productionOrderId: string;

  @ManyToOne(() => ProductionOrderEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productionOrderId' })
  productionOrder?: ProductionOrderEntity;

  @ApiProperty({
    enum: NSMaterial.EMaterialRequestStatus,
    default: NSMaterial.EMaterialRequestStatus.DRAFT,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSMaterial.EMaterialRequestStatus.DRAFT,
  })
  status: NSMaterial.EMaterialRequestStatus;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  note?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  submittedAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  approvedAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  closedAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  cancelledAt?: Date | null;

  @OneToMany(() => MaterialRequestLineEntity, (line) => line.materialRequest)
  lines?: MaterialRequestLineEntity[];

  @OneToMany(
    () => MaterialAllocationEntity,
    (allocation) => allocation.materialRequest,
  )
  allocations?: MaterialAllocationEntity[];
}
