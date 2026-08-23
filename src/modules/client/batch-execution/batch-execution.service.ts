import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSApproval, NSAudit, NSProduction } from '~/common/enums';
import { AuditEventRepo, BatchRepo } from '~/domains/primary';
import { ApprovalRequestService } from '../approval/approval-request.service';
import {
  assertBatchTransition,
  assertCanClose,
  assertCanReconcile,
} from './domain/batch-lifecycle';
import { ReconcileBatchDto } from './dto/reconcile-batch.dto';

@Injectable()
export class BatchExecutionService {
  constructor(
    @InjectRepo(BatchRepo)
    private readonly batchRepo: BatchRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
    private readonly approvalRequestService: ApprovalRequestService,
  ) {}

  async getById(id: string) {
    const batch = await this.batchRepo.findOne({ where: { id } });
    if (!batch) {
      throw new BusinessException(`Batch "${id}" not found`);
    }
    return batch;
  }

  @DefTransaction()
  async ready(id: string) {
    return this.transition(
      id,
      NSProduction.EBatchStatus.READY,
      NSAudit.EAction.BATCH_READY,
    );
  }

  @DefTransaction()
  async start(id: string) {
    return this.transition(
      id,
      NSProduction.EBatchStatus.RUNNING,
      NSAudit.EAction.BATCH_STARTED,
      { from: NSProduction.EBatchStatus.DISPATCHED },
    );
  }

  @DefTransaction()
  async pause(id: string) {
    return this.transition(
      id,
      NSProduction.EBatchStatus.PAUSED,
      NSAudit.EAction.BATCH_PAUSED,
      { from: NSProduction.EBatchStatus.RUNNING },
    );
  }

  @DefTransaction()
  async resume(id: string) {
    return this.transition(
      id,
      NSProduction.EBatchStatus.RUNNING,
      NSAudit.EAction.BATCH_RESUMED,
      { from: NSProduction.EBatchStatus.PAUSED },
    );
  }

  @DefTransaction()
  async hold(id: string) {
    const batch = await this.lockBatch(id);
    if (
      batch.status !== NSProduction.EBatchStatus.RUNNING &&
      batch.status !== NSProduction.EBatchStatus.PAUSED
    ) {
      throw new BusinessException(
        `Batch cannot be held from status "${batch.status}" (expected RUNNING or PAUSED)`,
      );
    }
    assertBatchTransition(batch.status, NSProduction.EBatchStatus.HOLD);
    batch.status = NSProduction.EBatchStatus.HOLD;
    const saved = await this.batchRepo.save(batch);
    await this.auditEventRepo.record({
      action: NSAudit.EAction.BATCH_HELD,
      subjectType: 'BATCH',
      subjectId: saved.id!,
      metadata: {
        batchNumber: saved.batchNumber,
        status: saved.status,
      },
    });
    return saved;
  }

  @DefTransaction()
  async unhold(id: string) {
    return this.transition(
      id,
      NSProduction.EBatchStatus.RUNNING,
      NSAudit.EAction.BATCH_UNHELD,
      { from: NSProduction.EBatchStatus.HOLD },
    );
  }

  @DefTransaction()
  async requestReconcileOverride(id: string, note?: string) {
    const batch = await this.getById(id);
    return this.approvalRequestService.create({
      approvalType: NSApproval.EType.BATCH_RECONCILE_OVERRIDE,
      subjectType: 'BATCH',
      subjectId: batch.id!,
      payload: {
        batchNumber: batch.batchNumber,
        planQty: Number(batch.planQty),
        goodQty: Number(batch.goodQty),
        rejectQty: Number(batch.rejectQty),
        scrapQty: Number(batch.scrapQty),
        note: note?.trim() || null,
      },
    });
  }

  @DefTransaction()
  async reconcile(id: string, dto: ReconcileBatchDto = {}) {
    const batch = await this.lockBatch(id);
    if (dto.force === true) {
      const approved = await this.approvalRequestService.findApprovedBySubject({
        approvalType: NSApproval.EType.BATCH_RECONCILE_OVERRIDE,
        subjectType: 'BATCH',
        subjectId: batch.id!,
      });
      if (!approved) {
        throw new BusinessException(
          'Force reconcile requires an approved BATCH_RECONCILE_OVERRIDE request',
        );
      }
    }
    assertCanReconcile({
      status: batch.status,
      planQty: Number(batch.planQty),
      goodQty: Number(batch.goodQty),
      rejectQty: Number(batch.rejectQty),
      scrapQty: Number(batch.scrapQty),
      reconciledAt: batch.reconciledAt,
      force: dto.force,
      note: dto.note,
    });

    batch.reconciledAt = new Date();
    batch.reconcileNote = dto.note?.trim() || null;
    const saved = await this.batchRepo.save(batch);
    await this.auditEventRepo.record({
      action: NSAudit.EAction.BATCH_RECONCILED,
      subjectType: 'BATCH',
      subjectId: saved.id!,
      metadata: {
        batchNumber: saved.batchNumber,
        planQty: Number(saved.planQty),
        goodQty: Number(saved.goodQty),
        rejectQty: Number(saved.rejectQty),
        scrapQty: Number(saved.scrapQty),
        force: dto.force === true,
        note: saved.reconcileNote,
      },
    });
    return saved;
  }

  @DefTransaction()
  async close(id: string) {
    const batch = await this.lockBatch(id);
    assertCanClose({
      status: batch.status,
      reconciledAt: batch.reconciledAt,
      qcStatus: batch.qcStatus,
    });
    batch.status = NSProduction.EBatchStatus.CLOSED;
    batch.closedAt = new Date();
    const saved = await this.batchRepo.save(batch);
    await this.auditEventRepo.record({
      action: NSAudit.EAction.BATCH_CLOSED,
      subjectType: 'BATCH',
      subjectId: saved.id!,
      metadata: {
        batchNumber: saved.batchNumber,
        closedAt: saved.closedAt,
        reconciledAt: saved.reconciledAt,
      },
    });
    return saved;
  }

  private async lockBatch(id: string) {
    const batch = await this.batchRepo.findForUpdateById(id);
    if (!batch) {
      throw new BusinessException(`Batch "${id}" not found`);
    }
    return batch;
  }

  private async transition(
    id: string,
    to: NSProduction.EBatchStatus,
    action: NSAudit.EAction,
    options?: { from?: NSProduction.EBatchStatus },
  ) {
    const batch = await this.lockBatch(id);
    if (options?.from && batch.status !== options.from) {
      throw new BusinessException(
        `Batch cannot transition to "${to}" from "${batch.status}" (expected "${options.from}")`,
      );
    }
    assertBatchTransition(batch.status, to);
    batch.status = to;
    const saved = await this.batchRepo.save(batch);
    await this.auditEventRepo.record({
      action,
      subjectType: 'BATCH',
      subjectId: saved.id!,
      metadata: {
        batchNumber: saved.batchNumber,
        status: saved.status,
      },
    });
    return saved;
  }
}
