import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { configEnv } from '~/@config/env';
import { BusinessException } from '~/@systems/exceptions';
import { NSOutbox } from '~/common/enums';
import {
  ProductionOutboxQueueMessage,
} from '~/modules/@share/rabbitmq/rabbitmq.constants';
import { RabbitMqService } from '~/modules/@share/rabbitmq/rabbitmq.service';
import { ScadaDispatchService } from './scada-dispatch.service';

@Injectable()
export class ProductionOrderReleasedConsumer implements OnModuleInit {
  private readonly logger = new Logger(ProductionOrderReleasedConsumer.name);

  constructor(
    private readonly rabbitMqService: RabbitMqService,
    private readonly scadaDispatchService: ScadaDispatchService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!this.rabbitMqService.isEnabled()) {
      this.logger.warn(
        'RabbitMQ consumer skipped (broker disabled / unavailable)',
      );
      return;
    }

    const { RABBITMQ_QUEUE_PRODUCTION_EVENTS } = configEnv();
    const queue = RABBITMQ_QUEUE_PRODUCTION_EVENTS;

    await this.rabbitMqService.consume(queue, async (content) => {
      await this.handleMessage(content as unknown as ProductionOutboxQueueMessage);
    });
  }

  private async handleMessage(
    message: ProductionOutboxQueueMessage,
  ): Promise<void> {
    if (
      message.eventType !== NSOutbox.EEventType.PRODUCTION_ORDER_RELEASED
    ) {
      throw new BusinessException(
        `Unsupported queue eventType "${message.eventType}"`,
      );
    }

    this.logger.log(
      `[RMQ CONSUMER] outboxId=${message.outboxMessageId} aggregateId=${message.aggregateId}`,
    );

    await this.scadaDispatchService.dispatchFromPayload(message.payload);
  }
}
