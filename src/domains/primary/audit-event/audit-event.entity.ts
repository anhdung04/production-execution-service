import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index } from 'typeorm';
import { NSAudit } from '~/common/enums';
import { PrimaryBaseEntity } from '../primary-base.entity';

@Entity('audit_event')
@Index(['subjectType', 'subjectId', 'createdDate'])
@Index('UQ_audit_event_action_external_id', ['action', 'externalId'], {
  unique: true,
  where: '"externalId" IS NOT NULL',
})
export class AuditEventEntity extends PrimaryBaseEntity {
  @ApiProperty({ enum: NSAudit.EAction })
  @Index()
  @Column({ type: 'varchar', length: 64 })
  action: NSAudit.EAction;

  @ApiProperty()
  @Column({ type: 'varchar', length: 32 })
  actorType: string;

  @ApiProperty()
  @Index()
  @Column({ type: 'varchar', length: 128 })
  actorId: string;

  @ApiProperty()
  @Column({ type: 'varchar', length: 64 })
  sourceSystem: string;

  @ApiProperty()
  @Column({ type: 'varchar', length: 64 })
  subjectType: string;

  @ApiPropertyOptional()
  @Column({ type: 'uuid', nullable: true })
  subjectId?: string | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'varchar', length: 128, nullable: true })
  correlationId?: string | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'varchar', length: 128, nullable: true })
  externalId?: string | null;

  @ApiProperty()
  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, unknown>;
}
