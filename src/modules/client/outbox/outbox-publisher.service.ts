import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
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
import { ScadaDispatchService } from './scada-dispatch.service';

const DEFAULT_BATCH_SIZE = 20;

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
    await this.processPending(DEFAULT_BATCH_SIZE);
  }

  async processPending(
    limit = DEFAULT_BATCH_SIZE,
  ): Promise<ProcessOutboxResponseDto> {
    if (this.isRunning) {
      this.logger.debug('Outbox worker already running — skip');
      return { processed: 0, sent: 0, failed: 0, items: [] };
    }

    this.isRunning = true;
    try {
      const messages = await this.outboxMessageRepo.find({
        where: { status: NSOutbox.EStatus.PENDING },
        order: { createdDate: 'ASC' },
        take: limit,
      });

      const items: ProcessOutboxResultItemDto[] = [];
      let sent = 0;
      let failed = 0;

      for (const message of messages) {
        const result = await this.processOne(message);
        items.push(result);
        if (result.status === 'SENT') sent += 1;
        else failed += 1;
      }

      if (items.length > 0) {
        this.logger.log(
          `Outbox batch done: processed=${items.length} sent=${sent} failed=${failed}`,
        );
      }

      return {
        processed: items.length,
        sent,
        failed,
        items,
      };
    } finally {
      this.isRunning = false;
    }
  }

  private async processOne(
    message: OutboxMessageEntity,
  ): Promise<ProcessOutboxResultItemDto> {
    try {
      await this.publish(message);

      message.status = NSOutbox.EStatus.SENT;
      message.attempts = (message.attempts ?? 0) + 1;
      message.lastError = null;
      message.processedAt = new Date();
      await this.outboxMessageRepo.save(message);

      return {
        id: message.id!,
        eventType: String(message.eventType),
        aggregateId: message.aggregateId,
        status: 'SENT',
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      message.status = NSOutbox.EStatus.FAILED;
      message.attempts = (message.attempts ?? 0) + 1;
      message.lastError = errorMessage;
      message.processedAt = new Date();
      await this.outboxMessageRepo.save(message);

      this.logger.error(
        `Outbox message ${message.id} failed: ${errorMessage}`,
      );

      return {
        id: message.id!,
        eventType: String(message.eventType),
        aggregateId: message.aggregateId,
        status: 'FAILED',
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
}
