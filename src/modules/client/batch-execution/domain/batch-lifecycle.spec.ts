import { NSProduction, NSQuality } from '~/common/enums';
import {
  assertBatchTransition,
  assertCanClose,
  assertCanReconcile,
  assertPartialCompletionAllowed,
  meetsPlanQty,
  reportedQty,
} from './batch-lifecycle';

describe('batch-lifecycle', () => {
  const E = NSProduction.EBatchStatus;

  describe('assertBatchTransition', () => {
    it.each([
      [E.PLANNED, E.READY],
      [E.READY, E.DISPATCHED],
      [E.PLANNED, E.DISPATCHED],
      [E.DISPATCHED, E.RUNNING],
      [E.RUNNING, E.PAUSED],
      [E.PAUSED, E.RUNNING],
      [E.RUNNING, E.HOLD],
      [E.PAUSED, E.HOLD],
      [E.HOLD, E.RUNNING],
      [E.RUNNING, E.COMPLETED],
      [E.COMPLETED, E.CLOSED],
    ])('allows %s → %s', (from, to) => {
      expect(() => assertBatchTransition(from, to)).not.toThrow();
    });

    it.each([
      [E.PLANNED, E.RUNNING],
      [E.READY, E.RUNNING],
      [E.DISPATCHED, E.PAUSED],
      [E.HOLD, E.PAUSED],
      [E.COMPLETED, E.RUNNING],
      [E.CLOSED, E.COMPLETED],
      [E.CANCELLED, E.RUNNING],
    ])('rejects %s → %s', (from, to) => {
      expect(() => assertBatchTransition(from, to)).toThrow(
        /cannot transition/,
      );
    });
  });

  describe('assertPartialCompletionAllowed', () => {
    it('allows RUNNING', () => {
      expect(() => assertPartialCompletionAllowed(E.RUNNING)).not.toThrow();
    });

    it.each([E.PAUSED, E.HOLD, E.COMPLETED, E.CLOSED, E.DISPATCHED])(
      'rejects %s',
      (status) => {
        expect(() => assertPartialCompletionAllowed(status)).toThrow(
          /Partial completion only allowed/,
        );
      },
    );
  });

  describe('reportedQty / meetsPlanQty', () => {
    it('sums good + reject + scrap', () => {
      expect(reportedQty(80, 10, 5)).toBe(95);
    });

    it('meets plan when reported >= plan within epsilon', () => {
      expect(meetsPlanQty(100, 100)).toBe(true);
      expect(meetsPlanQty(99.999999999, 100)).toBe(true);
      expect(meetsPlanQty(99, 100)).toBe(false);
    });
  });

  describe('assertCanReconcile', () => {
    const base = {
      status: E.COMPLETED,
      planQty: 100,
      goodQty: 90,
      rejectQty: 5,
      scrapQty: 5,
      reconciledAt: null as Date | null,
    };

    it('allows when reported meets plan', () => {
      expect(() => assertCanReconcile(base)).not.toThrow();
    });

    it('rejects when below plan without force', () => {
      expect(() =>
        assertCanReconcile({ ...base, rejectQty: 0, scrapQty: 0 }),
      ).toThrow(/below plan qty/);
    });

    it('allows force with note', () => {
      expect(() =>
        assertCanReconcile({
          ...base,
          rejectQty: 0,
          scrapQty: 0,
          force: true,
          note: 'short run approved',
        }),
      ).not.toThrow();
    });

    it('requires note when force', () => {
      expect(() =>
        assertCanReconcile({
          ...base,
          rejectQty: 0,
          scrapQty: 0,
          force: true,
          note: '  ',
        }),
      ).toThrow(/note is required/);
    });

    it('rejects non-COMPLETED', () => {
      expect(() =>
        assertCanReconcile({ ...base, status: E.RUNNING }),
      ).toThrow(/only be reconciled from COMPLETED/);
    });

    it('rejects already reconciled', () => {
      expect(() =>
        assertCanReconcile({ ...base, reconciledAt: new Date() }),
      ).toThrow(/already reconciled/);
    });
  });

  describe('assertCanClose', () => {
    it('allows COMPLETED + reconciled + QC_PASSED', () => {
      expect(() =>
        assertCanClose({
          status: E.COMPLETED,
          reconciledAt: new Date(),
          qcStatus: NSQuality.EQcStatus.QC_PASSED,
        }),
      ).not.toThrow();
    });

    it('allows COMPLETED + reconciled when qcStatus is NONE (legacy)', () => {
      expect(() =>
        assertCanClose({
          status: E.COMPLETED,
          reconciledAt: new Date(),
          qcStatus: NSQuality.EQcStatus.NONE,
        }),
      ).not.toThrow();
    });

    it('requires QC pass before close when qc is pending', () => {
      expect(() =>
        assertCanClose({
          status: E.COMPLETED,
          reconciledAt: new Date(),
          qcStatus: NSQuality.EQcStatus.QC_PENDING,
        }),
      ).toThrow(/QC must be passed/);
    });

    it('requires reconcile', () => {
      expect(() =>
        assertCanClose({ status: E.COMPLETED, reconciledAt: null }),
      ).toThrow(/must be reconciled/);
    });

    it('requires COMPLETED', () => {
      expect(() =>
        assertCanClose({
          status: E.RUNNING,
          reconciledAt: new Date(),
        }),
      ).toThrow(/only be closed from COMPLETED/);
    });
  });
});
