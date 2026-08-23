import { NSErp } from '~/common/enums';
import {
  assertCanAckExport,
  assertCanClaimExport,
  assertCanFailExport,
  assertCanReconcileExport,
  assertCanRetryExport,
  nextStatusAfterAck,
  nextStatusAfterClaim,
  nextStatusAfterFail,
  nextStatusAfterReconcile,
  nextStatusAfterRetry,
  pullableExportStatuses,
} from './erp-export-lifecycle';

describe('erp-export-lifecycle', () => {
  const E = NSErp.EMaterialTransactionExportStatus;

  describe('assertCanClaimExport', () => {
    it.each([E.PENDING, E.FAILED])('allows %s', (status) => {
      expect(() => assertCanClaimExport(status)).not.toThrow();
    });

    it('rejects EXPORTED', () => {
      expect(() => assertCanClaimExport(E.EXPORTED)).toThrow(/cannot be exported/);
    });
  });

  describe('assertCanAckExport', () => {
    it('requires EXPORTED', () => {
      expect(() => assertCanAckExport(E.EXPORTED)).not.toThrow();
      expect(() => assertCanAckExport(E.PENDING)).toThrow(/ACKNOWLEDGED|EXPORTED/);
    });
  });

  describe('assertCanReconcileExport', () => {
    it('requires ACKNOWLEDGED', () => {
      expect(() => assertCanReconcileExport(E.ACKNOWLEDGED)).not.toThrow();
      expect(() => assertCanReconcileExport(E.EXPORTED)).toThrow(/reconciled/);
    });
  });

  describe('next status helpers', () => {
    it('maps claim/ack/fail/reconcile/retry', () => {
      expect(nextStatusAfterClaim()).toBe(E.EXPORTED);
      expect(nextStatusAfterAck()).toBe(E.ACKNOWLEDGED);
      expect(nextStatusAfterFail()).toBe(E.FAILED);
      expect(nextStatusAfterReconcile()).toBe(E.RECONCILED);
      expect(nextStatusAfterRetry()).toBe(E.PENDING);
    });
  });

  describe('pullableExportStatuses', () => {
    it('returns pending+failed when claim=true', () => {
      expect(pullableExportStatuses(true)).toEqual([E.PENDING, E.FAILED]);
    });

    it('returns all when claim=false', () => {
      expect(pullableExportStatuses(false)).toHaveLength(5);
    });
  });

  describe('assertCanFailExport', () => {
    it('requires EXPORTED', () => {
      expect(() => assertCanFailExport(E.EXPORTED)).not.toThrow();
    });
  });

  describe('assertCanRetryExport', () => {
    it('requires FAILED', () => {
      expect(() => assertCanRetryExport(E.FAILED)).not.toThrow();
    });
  });
});
