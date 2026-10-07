import { Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefGet, DefPost } from 'ape-nestjs-typeorm3-kit';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import {
  ListOutboxQueryDto,
  ListOutboxResponseDto,
  OutboxIdParamDto,
  RetryOutboxResponseDto,
} from './dto/outbox-operations.dto';
import {
  ProcessOutboxQueryDto,
  ProcessOutboxResponseDto,
} from './dto/process-outbox.dto';
import { OutboxOperationsService } from './outbox-operations.service';
import { OutboxPublisherService } from './outbox-publisher.service';

@DefController('outbox')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class OutboxController {
  constructor(
    private readonly outboxPublisherService: OutboxPublisherService,
    private readonly outboxOperationsService: OutboxOperationsService,
  ) {}

  @DefGet('', {
    summary: 'List outbox delivery state for operations',
  })
  @RequireScopes(PERMISSION_CODES.OUTBOX.VIEW)
  list(
    @Query() query: ListOutboxQueryDto,
  ): Promise<ListOutboxResponseDto> {
    return this.outboxOperationsService.list(query);
  }

  @DefPost('process', {
    summary: 'Claim and process available outbox messages',
  })
  @RequireScopes(PERMISSION_CODES.OUTBOX.MANAGE)
  async process(
    @Query() query: ProcessOutboxQueryDto,
  ): Promise<ProcessOutboxResponseDto> {
    return this.outboxPublisherService.processPending(query.limit ?? 20);
  }

  @DefPost(':id/retry', {
    summary: 'Retry a failed or dead-lettered outbox message',
  })
  @RequireScopes(PERMISSION_CODES.OUTBOX.MANAGE)
  retry(@Param() params: OutboxIdParamDto): Promise<RetryOutboxResponseDto> {
    return this.outboxOperationsService.retry(params.id);
  }
}
