import { Column, Entity, Index } from 'typeorm';
import { PrimaryBaseEntity } from '../primary-base.entity';

@Entity('idempotency_request')
@Index(['sourceSystem', 'operation', 'externalId'], { unique: true })
export class IdempotencyRequestEntity extends PrimaryBaseEntity {
  @Column({ type: 'varchar', length: 64 })
  sourceSystem: string;

  @Column({ type: 'varchar', length: 64 })
  operation: string;

  @Column({ type: 'varchar', length: 128 })
  externalId: string;

  @Column({ type: 'char', length: 64 })
  requestHash: string;

  @Column({ type: 'jsonb', nullable: true })
  response?: Record<string, unknown> | null;
}
