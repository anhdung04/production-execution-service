import { Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { BatchEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import { BatchExecutionService } from './batch-execution.service';
import { ReconcileBatchDto } from './dto/reconcile-batch.dto';

/**
 * Shares the `batches` prefix with BatchScheduleController (`PATCH :id/assign`).
 * Lifecycle routes use distinct path segments to avoid collisions.
 */
@DefController('batches')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class BatchExecutionController {
  constructor(
    private readonly batchExecutionService: BatchExecutionService,
  ) {}

  @DefGet(':id', { summary: 'Get batch detail (qty rollups + lifecycle)' })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  getById(@Param('id') id: string): Promise<BatchEntity> {
    return this.batchExecutionService.getById(id);
  }

  @DefPost(':id/ready', { summary: 'PLANNED → READY' })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  ready(@Param('id') id: string): Promise<BatchEntity> {
    return this.batchExecutionService.ready(id);
  }

  @DefPost(':id/start', { summary: 'DISPATCHED → RUNNING' })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  start(@Param('id') id: string): Promise<BatchEntity> {
    return this.batchExecutionService.start(id);
  }

  @DefPost(':id/pause', { summary: 'RUNNING → PAUSED' })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  pause(@Param('id') id: string): Promise<BatchEntity> {
    return this.batchExecutionService.pause(id);
  }

  @DefPost(':id/resume', { summary: 'PAUSED → RUNNING' })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  resume(@Param('id') id: string): Promise<BatchEntity> {
    return this.batchExecutionService.resume(id);
  }

  @DefPost(':id/hold', { summary: 'RUNNING|PAUSED → HOLD' })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  hold(@Param('id') id: string): Promise<BatchEntity> {
    return this.batchExecutionService.hold(id);
  }

  @DefPost(':id/unhold', { summary: 'HOLD → RUNNING' })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  unhold(@Param('id') id: string): Promise<BatchEntity> {
    return this.batchExecutionService.unhold(id);
  }

  @DefPost(':id/request-reconcile-override', {
    summary: 'Request supervisor approval for force reconcile',
    bodyType: ReconcileBatchDto,
  })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  requestReconcileOverride(
    @Param('id') id: string,
    @Body() dto: ReconcileBatchDto,
  ) {
    return this.batchExecutionService.requestReconcileOverride(
      id,
      dto?.note ?? undefined,
    );
  }

  @DefPost(':id/reconcile', {
    summary: 'Reconcile COMPLETED batch (reported vs plan)',
    bodyType: ReconcileBatchDto,
  })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  reconcile(
    @Param('id') id: string,
    @Body() dto: ReconcileBatchDto,
  ): Promise<BatchEntity> {
    return this.batchExecutionService.reconcile(id, dto ?? {});
  }

  @DefPost(':id/close', {
    summary: 'COMPLETED + reconciled → CLOSED',
  })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  close(@Param('id') id: string): Promise<BatchEntity> {
    return this.batchExecutionService.close(id);
  }
}
