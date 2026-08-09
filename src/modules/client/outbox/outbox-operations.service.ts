import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { NSAudit, NSOutbox } from '~/common/enums';
import { AuditEventRepo, OutboxMessageRepo } from '~/domains/primary';
import {
  ListOutboxQueryDto,
  ListOutboxResponseDto,
  RetryOutboxResponseDto,
} from './dto/outbox-operations.dto';

@Injectable()
export class OutboxOperationsService {
  constructor(
    @InjectRepo(OutboxMessageRepo)
    private readonly outboxMessageRepo: OutboxMessageRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
  ) {}

  async list(query: ListOutboxQueryDto): Promise<ListOutboxResponseDto> {
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 20;
    const [messages, total] = await this.outboxMessageRepo.listOperational({
      status: query.status,
      eventType: query.eventType,
      aggregateId: query.aggregateId,
      pageIndex,
      pageSize,
    });

    return {
      total,
      pageIndex,
      pageSize,
      items: messages.map((message) => ({
        id: message.id!,
        eventType: String(message.eventType),
        aggregateType: String(message.aggregateType),
        aggregateId: message.aggregateId,
        status: message.status,
        attempts: message.attempts,
        lastError: message.lastError ?? null,
        nextAttemptAt: message.nextAttemptAt ?? null,
        lockedAt: message.lockedAt ?? null,
        deadLetteredAt: message.deadLetteredAt ?? null,
        processedAt: message.processedAt ?? null,
        createdDate: message.createdDate!,
      })),
    };
  }

  @DefTransaction()
  async retry(id: string): Promise<RetryOutboxResponseDto> {
    if (await this.outboxMessageRepo.retryFailed(id)) {
      await this.auditEventRepo.record({
        action: NSAudit.EAction.OUTBOX_RETRIED,
        subjectType: 'OUTBOX_MESSAGE',
        subjectId: id,
        metadata: { status: NSOutbox.EStatus.RETRY },
      });
      return { id, status: NSOutbox.EStatus.RETRY };
    }

    const message = await this.outboxMessageRepo.findOne({ where: { id } });
    if (!message) {
      throw new NotFoundException(`Outbox message "${id}" not found`);
    }

    throw new ConflictException(
      `Outbox message "${id}" cannot be retried from status "${message.status}"`,
    );
  }
}
