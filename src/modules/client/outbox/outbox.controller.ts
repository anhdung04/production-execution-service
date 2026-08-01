import { Query } from '@nestjs/common';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import {
  ProcessOutboxQueryDto,
  ProcessOutboxResponseDto,
} from './dto/process-outbox.dto';
import { OutboxPublisherService } from './outbox-publisher.service';

@DefController('outbox')
export class OutboxController {
  constructor(
    private readonly outboxPublisherService: OutboxPublisherService,
  ) {}

  @DefPost('process', {
    summary: 'Process PENDING outbox messages (manual trigger / demo)',
  })
  async process(
    @Query() query: ProcessOutboxQueryDto,
  ): Promise<ProcessOutboxResponseDto> {
    return this.outboxPublisherService.processPending(query.limit ?? 20);
  }
}
