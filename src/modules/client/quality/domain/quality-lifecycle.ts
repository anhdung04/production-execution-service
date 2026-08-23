import { BusinessException } from '~/@systems/exceptions';
import { NSProduction, NSQuality } from '~/common/enums';

export function evaluateCharacteristic(params: {
  measuredValue: number;
  specMin?: number | null;
  specMax?: number | null;
}): boolean {
  const value = Number(params.measuredValue);
  if (params.specMin != null && value < Number(params.specMin)) {
    return false;
  }
  if (params.specMax != null && value > Number(params.specMax)) {
    return false;
  }
  return true;
}

export function deriveInspectionResult(
  results: { passFail: boolean; isRequired?: boolean }[],
): NSQuality.EInspectionResult {
  if (results.length === 0) {
    throw new BusinessException('Inspection requires at least one result');
  }

  const requiredFails = results.filter(
    (r) => r.isRequired !== false && !r.passFail,
  );
  if (requiredFails.length > 0) {
    return NSQuality.EInspectionResult.FAIL;
  }

  const optionalFails = results.filter(
    (r) => r.isRequired === false && !r.passFail,
  );
  if (optionalFails.length > 0) {
    return NSQuality.EInspectionResult.CONDITIONAL;
  }

  return NSQuality.EInspectionResult.PASS;
}

export function assertBatchCanStartInspection(params: {
  batchStatus: NSProduction.EBatchStatus;
  qcStatus: NSQuality.EQcStatus;
}): void {
  if (params.batchStatus !== NSProduction.EBatchStatus.COMPLETED) {
    throw new BusinessException(
      `Inspection can only start on COMPLETED batch (got "${params.batchStatus}")`,
    );
  }
  if (
    params.qcStatus !== NSQuality.EQcStatus.QC_PENDING &&
    params.qcStatus !== NSQuality.EQcStatus.QC_FAILED
  ) {
    throw new BusinessException(
      `Inspection cannot start when qcStatus is "${params.qcStatus}"`,
    );
  }
}

export function assertCanCompleteInspection(
  status: NSQuality.EInspectionStatus,
): void {
  if (status !== NSQuality.EInspectionStatus.IN_PROGRESS) {
    throw new BusinessException(
      `Inspection can only be completed from IN_PROGRESS (got "${status}")`,
    );
  }
}

export function assertCanReleaseFinishedGood(
  qcStatus: NSQuality.EQcStatus,
): void {
  if (
    qcStatus !== NSQuality.EQcStatus.QC_PASSED &&
    qcStatus !== NSQuality.EQcStatus.RELEASED
  ) {
    throw new BusinessException(
      `Finished good can only be released after QC pass (got "${qcStatus}")`,
    );
  }
}

export function assertCanCloseWithQc(params: {
  qcStatus: NSQuality.EQcStatus;
}): void {
  if (
    params.qcStatus !== NSQuality.EQcStatus.RELEASED &&
    params.qcStatus !== NSQuality.EQcStatus.QC_PASSED
  ) {
    throw new BusinessException(
      `Batch QC must be passed/released before close (got "${params.qcStatus}")`,
    );
  }
}

export function mapInspectionResultToBatchQc(
  result: NSQuality.EInspectionResult,
): NSQuality.EQcStatus {
  switch (result) {
    case NSQuality.EInspectionResult.PASS:
    case NSQuality.EInspectionResult.CONDITIONAL:
      return NSQuality.EQcStatus.QC_PASSED;
    case NSQuality.EInspectionResult.FAIL:
      return NSQuality.EQcStatus.QC_FAILED;
    default:
      throw new BusinessException(`Unsupported inspection result "${result}"`);
  }
}

export function assertCanDisposition(params: {
  disposition: NSQuality.EDisposition;
  dispositionStatus: NSQuality.EDispositionStatus;
  note?: string | null;
}): void {
  if (params.disposition === NSQuality.EDisposition.PENDING) {
    throw new BusinessException('Disposition must be SCRAP, REWORK, or DEVIATION');
  }
  if (params.dispositionStatus !== NSQuality.EDispositionStatus.PENDING) {
    throw new BusinessException('Non-conformance is already dispositioned');
  }
  if (
    params.disposition === NSQuality.EDisposition.DEVIATION &&
    !params.note?.trim()
  ) {
    throw new BusinessException(
      'Disposition note is required for DEVIATION approval',
    );
  }
}

export function batchQcAfterDisposition(
  disposition: NSQuality.EDisposition,
): NSQuality.EQcStatus {
  switch (disposition) {
    case NSQuality.EDisposition.SCRAP:
      return NSQuality.EQcStatus.QC_FAILED;
    case NSQuality.EDisposition.REWORK:
      return NSQuality.EQcStatus.QC_PENDING;
    case NSQuality.EDisposition.DEVIATION:
      return NSQuality.EQcStatus.QC_PASSED;
    default:
      throw new BusinessException(`Unsupported disposition "${disposition}"`);
  }
}
