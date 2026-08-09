import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { RequestContext } from '~/@core/context';
import { KEY_SESSION_CONTEXT } from '~/common/constants';
import { NSAudit } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { AuditEventEntity } from './audit-event.entity';

export interface RecordAuditEvent {
  action: NSAudit.EAction;
  subjectType: string;
  subjectId?: string | null;
  externalId?: string | null;
  metadata?: Record<string, unknown>;
}

interface AuditActor {
  type: string;
  id: string;
  sourceSystem: string;
}

@DefEntityRepository(AuditEventEntity)
export class AuditEventRepo extends PrimaryRepo<AuditEventEntity> {
  async record(event: RecordAuditEvent): Promise<AuditEventEntity> {
    const actor =
      RequestContext.getAttribute<AuditActor>(
        KEY_SESSION_CONTEXT.AUTHENTICATED_ACTOR,
      ) ?? {
        type: 'SYSTEM',
        id: 'SYSTEM',
        sourceSystem: 'MES',
      };
    return this.save({
      action: event.action,
      actorType: actor.type,
      actorId: actor.id,
      sourceSystem: actor.sourceSystem,
      subjectType: event.subjectType,
      subjectId: event.subjectId ?? null,
      correlationId: RequestContext.currentId() ?? null,
      externalId: event.externalId ?? null,
      metadata: event.metadata ?? {},
      createdBy: actor.id,
      updatedBy: actor.id,
    });
  }
}
