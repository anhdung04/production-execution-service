import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
} from 'typeorm';
import { NSApproval } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';

@Entity('approval_request')
@Index(['approvalType', 'subjectType', 'subjectId', 'status'])
export class ApprovalRequestEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'APR-20260823-ABCD1234' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  requestNo: string;

  @ApiProperty({ enum: NSApproval.EType })
  @Index()
  @Column({ type: 'varchar', length: 64 })
  approvalType: NSApproval.EType;

  @ApiProperty({ example: 'MATERIAL_REQUEST' })
  @Column({ type: 'varchar', length: 64 })
  subjectType: string;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  subjectId: string;

  @ApiProperty({
    enum: NSApproval.EStatus,
    default: NSApproval.EStatus.PENDING,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSApproval.EStatus.PENDING,
  })
  status: NSApproval.EStatus;

  @ApiProperty()
  @Column({ type: 'varchar', length: 128 })
  requestedBy: string;

  @ApiProperty()
  @Column({ type: 'timestamptz' })
  requestedAt: Date;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 128, nullable: true })
  decidedBy?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  decidedAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  decisionNote?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'jsonb', default: {} })
  payload: Record<string, unknown>;
}
