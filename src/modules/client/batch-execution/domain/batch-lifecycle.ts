import { BusinessException } from '~/@systems/exceptions';
import { NSProduction, NSQuality } from '~/common/enums';
import { reportedOutputQty } from '~/modules/client/production/domain/apply-completion';

const E = NSProduction.EBatchStatus;

const BATCH_TRANSITIONS: Record<
  NSProduction.EBatchStatus,
  NSProduction.EBatchStatus[]
> = {
  [E.PLANNED]: [E.READY, E.DISPATCHED, E.CANCELLED],
  [E.READY]: [E.DISPATCHED, E.CANCELLED],
  [E.DISPATCHED]: [E.RUNNING, E.CANCELLED],
  [E.RUNNING]: [E.PAUSED, E.HOLD, E.COMPLETED, E.CANCELLED],
  [E.PAUSED]: [E.RUNNING, E.HOLD, E.CANCELLED],
  [E.HOLD]: [E.RUNNING, E.CANCELLED],
  [E.COMPLETED]: [E.CLOSED],
  [E.CLOSED]: [],
  [E.CANCELLED]: [],
};

export function assertBatchTransition(
  from: NSProduction.EBatchStatus,
  to: NSProduction.EBatchStatus,
): void {
  if (!BATCH_TRANSITIONS[from]?.includes(to)) {
    throw new BusinessException(
      `Batch cannot transition from "${from}" to "${to}"`,
    );
  }
}

export function assertPartialCompletionAllowed(
  status: NSProduction.EBatchStatus,
): void {
  if (status !== E.RUNNING) {
    throw new BusinessException(
      `Partial completion only allowed while RUNNING (got "${status}")`,
    );
  }
}

export function reportedQty(
  goodQty: number,
  rejectQty: number,
  scrapQty: number,
): number {
  return reportedOutputQty(goodQty, rejectQty, scrapQty);
}

export function meetsPlanQty(
  reported: number,
  planQty: number,
  epsilon = 1e-9,
): boolean {
  return Number(reported) + epsilon >= Number(planQty);
}

export function assertCanReconcile(params: {
  status: NSProduction.EBatchStatus;
  planQty: number;
  goodQty: number;
  rejectQty: number;
  scrapQty: number;
  reconciledAt?: Date | null;
  force?: boolean;
  note?: string | null;
}): void {
  if (params.status !== E.COMPLETED) {
    throw new BusinessException(
      `Batch can only be reconciled from COMPLETED (got "${params.status}")`,
    );
  }
  if (params.reconciledAt) {
    throw new BusinessException('Batch is already reconciled');
  }

  const reported = reportedQty(
    params.goodQty,
    params.rejectQty,
    params.scrapQty,
  );
  const force = params.force === true;

  if (!meetsPlanQty(reported, params.planQty)) {
    if (!force) {
      throw new BusinessException(
        `Reported output ${reported} is below plan qty ${params.planQty}; set force=true with a note to override`,
      );
    }
    if (!params.note?.trim()) {
      throw new BusinessException(
        'Reconcile note is required when force=true',
      );
    }
  }
}

export function assertCanClose(params: {
  status: NSProduction.EBatchStatus;
  reconciledAt?: Date | null;
  qcStatus?: NSQuality.EQcStatus;
}): void {
  if (params.status !== E.COMPLETED) {
    throw new BusinessException(
      `Batch can only be closed from COMPLETED (got "${params.status}")`,
    );
  }
  if (!params.reconciledAt) {
    throw new BusinessException(
      'Batch must be reconciled before it can be closed',
    );
  }
  if (
    params.qcStatus &&
    params.qcStatus !== NSQuality.EQcStatus.NONE &&
    params.qcStatus !== NSQuality.EQcStatus.RELEASED &&
    params.qcStatus !== NSQuality.EQcStatus.QC_PASSED
  ) {
    throw new BusinessException(
      `Batch QC must be passed/released before close (got "${params.qcStatus}")`,
    );
  }
  assertBatchTransition(E.COMPLETED, E.CLOSED);
}

export function allowedDispatchStatuses(): NSProduction.EBatchStatus[] {
  return [E.PLANNED, E.READY];
}
