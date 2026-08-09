import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { randomUUID } from 'crypto';
import { configEnv } from '~/@config/env';
import { BusinessException } from '~/@systems/exceptions';
import { NSOutbox } from '~/common/enums';
import { OutboxMessageEntity, OutboxMessageRepo } from '~/domains/primary';
import {
  ProductionOutboxQueueMessage,
} from '~/modules/@share/rabbitmq/rabbitmq.constants';
import { RabbitMqService } from '~/modules/@share/rabbitmq/rabbitmq.service';
import {
  ProcessOutboxResponseDto,
  ProcessOutboxResultItemDto,
} from './dto/process-outbox.dto';
import {
  calculateNextAttemptAt,
  normalizeOutboxError,
} from './domain/outbox-retry';
import { ScadaDispatchService } from './scada-dispatch.service';

const DEFAULT_BATCH_SIZE = 20;

interface OutboxPolicy {
  batchSize: number;
  maxAttempts: number;
  retryBaseMs: number;
  retryMaxMs: number;
  leaseMs: number;
}

@Injectable()
export class OutboxPublisherService {
  private readonly logger = new Logger(OutboxPublisherService.name);
  private isRunning = false;

  constructor(
    @InjectRepo(OutboxMessageRepo)
    private readonly outboxMessageRepo: OutboxMessageRepo,
    private readonly rabbitMqService: RabbitMqService,
    private readonly scadaDispatchService: ScadaDispatchService,
  ) {}

  @Cron(CronExpression.EVERY_10_SECONDS)
  async handleCron(): Promise<void> {
    await this.processPending();
  }

  async processPending(
    requestedLimit?: number,
  ): Promise<ProcessOutboxResponseDto> {
    if (this.isRunning) {
      this.logger.debug('Outbox worker already running — skip');
      return {
        processed: 0,
        sent: 0,
        failed: 0,
        retried: 0,
        deadLettered: 0,
        items: [],
      };
    }

    this.isRunning = true;
    try {
      const policy = this.getPolicy();
      const limit = requestedLimit ?? policy.batchSize;
      const recovered = await this.outboxMessageRepo.deadLetterExpiredLeases(
        policy.maxAttempts,
        policy.leaseMs,
      );
      if (recovered > 0) {
        this.logger.warn(
          `Dead-lettered ${recovered} exhausted outbox worker lease(s)`,
        );
      }

      const lockToken = randomUUID();
      const messages = await this.outboxMessageRepo.claimAvailable(
        limit,
        policy.maxAttempts,
        policy.leaseMs,
        lockToken,
      );

      const items: ProcessOutboxResultItemDto[] = [];
      let sent = 0;
      let retried = 0;
      let deadLettered = 0;

      for (const message of messages) {
        const result = await this.processOne(message, lockToken, policy);
        items.push(result);
        if (result.status === 'SENT') sent += 1;
        if (result.status === 'RETRY') retried += 1;
        if (result.status === 'DEAD_LETTER') deadLettered += 1;
      }

      if (items.length > 0) {
        this.logger.log(
          `Outbox batch done: processed=${items.length} sent=${sent} retry=${retried} deadLetter=${deadLettered}`,
        );
      }

      return {
        processed: items.length,
        sent,
        failed: retried + deadLettered,
        retried,
        deadLettered,
        items,
      };
    } finally {
      this.isRunning = false;
    }
  }

  private async processOne(
    message: OutboxMessageEntity,
    lockToken: string,
    policy: OutboxPolicy,
  ): Promise<ProcessOutboxResultItemDto> {
    try {
      await this.publish(message);

      const marked = await this.outboxMessageRepo.markSent(
        message.id!,
        lockToken,
      );
      if (!marked) {
        throw new BusinessException(
          `Outbox message "${message.id}" lost its worker lease after publishing`,
        );
      }

      return {
        id: message.id!,
        eventType: String(message.eventType),
        aggregateId: message.aggregateId,
        status: 'SENT',
      };
    } catch (error) {
      const errorMessage = normalizeOutboxError(error);
      const deadLetter = message.attempts >= policy.maxAttempts;
      const nextAttemptAt = deadLetter
        ? null
        : calculateNextAttemptAt(
            message.attempts,
            policy.retryBaseMs,
            policy.retryMaxMs,
          );
      const marked = await this.outboxMessageRepo.markFailed(
        message.id!,
        lockToken,
        errorMessage,
        nextAttemptAt,
        deadLetter,
      );

      if (marked) {
        this.logger.error(
          `Outbox message ${message.id} ${
            deadLetter ? 'dead-lettered' : `scheduled for ${nextAttemptAt!.toISOString()}`
          }: ${errorMessage}`,
        );
      } else {
        this.logger.warn(
          `Outbox message ${message.id} failure was not saved because its worker lease changed`,
        );
      }

      return {
        id: message.id!,
        eventType: String(message.eventType),
        aggregateId: message.aggregateId,
        status: deadLetter ? 'DEAD_LETTER' : 'RETRY',
        error: errorMessage,
      };
    }
  }

  private async publish(message: OutboxMessageEntity): Promise<void> {
    if (
      message.eventType !== NSOutbox.EEventType.PRODUCTION_ORDER_RELEASED
    ) {
      throw new BusinessException(
        `Unsupported outbox eventType "${message.eventType}"`,
      );
    }

    if (this.rabbitMqService.isEnabled()) {
      await this.publishToRabbit(message);
      return;
    }

    // Fallback when RabbitMQ is not configured (local/dev without broker)
    await this.scadaDispatchService.dispatchFromPayload(message.payload);
    this.logger.log(
      `[OUTBOX→SCADA direct] aggregateId=${message.aggregateId} (RabbitMQ disabled)`,
    );
  }

  private async publishToRabbit(message: OutboxMessageEntity): Promise<void> {
    const { RABBITMQ_QUEUE_PRODUCTION_EVENTS } = configEnv();
    const queueMessage: ProductionOutboxQueueMessage = {
      outboxMessageId: message.id!,
      eventType: String(message.eventType),
      aggregateType: String(message.aggregateType),
      aggregateId: message.aggregateId,
      payload: message.payload,
      publishedAt: new Date().toISOString(),
    };

    await this.rabbitMqService.publish(
      RABBITMQ_QUEUE_PRODUCTION_EVENTS,
      queueMessage,
    );

    this.logger.log(
      `[OUTBOX→RMQ] queue=${RABBITMQ_QUEUE_PRODUCTION_EVENTS} outboxId=${message.id} aggregateId=${message.aggregateId}`,
    );
  }

  private getPolicy(): OutboxPolicy {
    const {
      OUTBOX_BATCH_SIZE,
      OUTBOX_MAX_ATTEMPTS,
      OUTBOX_RETRY_BASE_MS,
      OUTBOX_RETRY_MAX_MS,
      OUTBOX_LEASE_MS,
    } = configEnv();

    return {
      batchSize: this.positive(OUTBOX_BATCH_SIZE, DEFAULT_BATCH_SIZE),
      maxAttempts: this.positive(OUTBOX_MAX_ATTEMPTS, 8),
      retryBaseMs: this.positive(OUTBOX_RETRY_BASE_MS, 5000),
      retryMaxMs: this.positive(OUTBOX_RETRY_MAX_MS, 900000),
      leaseMs: this.positive(OUTBOX_LEASE_MS, 60000),
    };
  }

  private positive(value: number, fallback: number): number {
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }
}
