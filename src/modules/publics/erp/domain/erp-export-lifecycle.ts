import { BusinessException } from '~/@systems/exceptions';
import { NSErp } from '~/common/enums';

const E = NSErp.EMaterialTransactionExportStatus;

export function assertCanClaimExport(
  status: NSErp.EMaterialTransactionExportStatus,
): void {
  if (status !== E.PENDING && status !== E.FAILED) {
    throw new BusinessException(
      `Transaction cannot be exported from status "${status}" (expected PENDING or FAILED)`,
    );
  }
}

export function assertCanAckExport(
  status: NSErp.EMaterialTransactionExportStatus,
): void {
  if (status !== E.EXPORTED) {
    throw new BusinessException(
      `Transaction cannot be acknowledged from status "${status}" (expected EXPORTED)`,
    );
  }
}

export function assertCanFailExport(
  status: NSErp.EMaterialTransactionExportStatus,
): void {
  if (status !== E.EXPORTED) {
    throw new BusinessException(
      `Transaction cannot be marked failed from status "${status}" (expected EXPORTED)`,
    );
  }
}

export function assertCanReconcileExport(
  status: NSErp.EMaterialTransactionExportStatus,
): void {
  if (status !== E.ACKNOWLEDGED) {
    throw new BusinessException(
      `Transaction cannot be reconciled from status "${status}" (expected ACKNOWLEDGED)`,
    );
  }
}

export function assertCanRetryExport(
  status: NSErp.EMaterialTransactionExportStatus,
): void {
  if (status !== E.FAILED) {
    throw new BusinessException(
      `Transaction cannot be retried from status "${status}" (expected FAILED)`,
    );
  }
}

export function nextStatusAfterClaim(): NSErp.EMaterialTransactionExportStatus {
  return E.EXPORTED;
}

export function nextStatusAfterAck(): NSErp.EMaterialTransactionExportStatus {
  return E.ACKNOWLEDGED;
}

export function nextStatusAfterFail(): NSErp.EMaterialTransactionExportStatus {
  return E.FAILED;
}

export function nextStatusAfterReconcile(): NSErp.EMaterialTransactionExportStatus {
  return E.RECONCILED;
}

export function nextStatusAfterRetry(): NSErp.EMaterialTransactionExportStatus {
  return E.PENDING;
}

export function pullableExportStatuses(
  claim: boolean,
): NSErp.EMaterialTransactionExportStatus[] {
  if (claim) {
    return [E.PENDING, E.FAILED];
  }
  return Object.values(E);
}
