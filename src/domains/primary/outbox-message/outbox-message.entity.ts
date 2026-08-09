import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index } from 'typeorm';
import { NSOutbox } from '~/common/enums';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';

@Entity('outbox_message')
@Index(['status', 'createdDate'])
@Index(['status', 'nextAttemptAt', 'createdDate'])
@Index(['aggregateType', 'aggregateId', 'eventType'], { unique: true })
export class OutboxMessageEntity extends PrimaryBaseEntity {
  @ApiProperty({ enum: NSOutbox.EEventType })
  @Index()
  @Column({ type: 'varchar', length: 128 })
  eventType: NSOutbox.EEventType | string;

  @ApiProperty({ enum: NSOutbox.EAggregateType })
  @Index()
  @Column({ type: 'varchar', length: 64 })
  aggregateType: NSOutbox.EAggregateType | string;

  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  aggregateId: string;

  @ApiProperty()
  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @ApiProperty({
    enum: NSOutbox.EStatus,
    default: NSOutbox.EStatus.PENDING,
  })
  @Index()
  @Column({
    type: 'varchar',
    length: 32,
    default: NSOutbox.EStatus.PENDING,
  })
  status: NSOutbox.EStatus;

  @ApiProperty({ default: 0 })
  @Column({ type: 'int', default: 0 })
  attempts: number;

  @ApiPropertyOptional()
  @Column({ type: 'text', nullable: true })
  lastError?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  processedAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  nextAttemptAt?: Date | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  lockedAt?: Date | null;

  @ApiPropertyOptional()
  @Index()
  @Column({ type: 'uuid', nullable: true })
  lockToken?: string | null;

  @ApiPropertyOptional()
  @Column({ type: 'timestamptz', nullable: true })
  deadLetteredAt?: Date | null;
}
