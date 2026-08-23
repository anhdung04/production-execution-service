import { NSProduction } from '~/common/enums';
import {
  assertBatchCanAcceptOutput,
  assertBatchCanFinalComplete,
  isFinalCompletion,
  reportedOutputQty,
  shouldCompleteOrder,
} from './apply-completion';

describe('apply-completion', () => {
  const E = NSProduction.EBatchStatus;

  describe('assertBatchCanAcceptOutput', () => {
    it('allows RUNNING', () => {
      expect(() => assertBatchCanAcceptOutput(E.RUNNING)).not.toThrow();
    });

    it.each([E.PAUSED, E.HOLD, E.COMPLETED, E.CLOSED, E.DISPATCHED])(
      'rejects %s',
      (status) => {
        expect(() => assertBatchCanAcceptOutput(status)).toThrow(
          /cannot accept output/,
        );
      },
    );
  });

  describe('assertBatchCanFinalComplete', () => {
    it('allows RUNNING', () => {
      expect(() => assertBatchCanFinalComplete(E.RUNNING)).not.toThrow();
    });

    it('rejects PAUSED', () => {
      expect(() => assertBatchCanFinalComplete(E.PAUSED)).toThrow(
        /cannot accept output/,
      );
    });
  });

  describe('isFinalCompletion', () => {
    it('defaults to true for backward compatibility', () => {
      expect(isFinalCompletion(undefined)).toBe(true);
      expect(isFinalCompletion(true)).toBe(true);
      expect(isFinalCompletion(false)).toBe(false);
    });
  });

  describe('reportedOutputQty', () => {
    it('sums good reject scrap', () => {
      expect(reportedOutputQty(40, 2, 1)).toBe(43);
    });
  });

  describe('shouldCompleteOrder', () => {
    it('requires all COMPLETED or CLOSED', () => {
      expect(
        shouldCompleteOrder([
          { status: E.COMPLETED },
          { status: E.CLOSED },
        ]),
      ).toBe(true);
      expect(
        shouldCompleteOrder([
          { status: E.COMPLETED },
          { status: E.RUNNING },
        ]),
      ).toBe(false);
      expect(shouldCompleteOrder([])).toBe(false);
    });
  });
});
