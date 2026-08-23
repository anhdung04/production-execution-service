import { NSQuality } from '~/common/enums';
import {
  assertBatchCanStartInspection,
  assertCanCloseWithQc,
  assertCanCompleteInspection,
  assertCanDisposition,
  assertCanReleaseFinishedGood,
  batchQcAfterDisposition,
  deriveInspectionResult,
  evaluateCharacteristic,
  mapInspectionResultToBatchQc,
} from './quality-lifecycle';

describe('quality-lifecycle', () => {
  describe('evaluateCharacteristic', () => {
    it('passes when within min/max', () => {
      expect(
        evaluateCharacteristic({
          measuredValue: 12,
          specMin: 10,
          specMax: 14,
        }),
      ).toBe(true);
    });

    it('fails below min or above max', () => {
      expect(
        evaluateCharacteristic({ measuredValue: 9, specMin: 10, specMax: 14 }),
      ).toBe(false);
      expect(
        evaluateCharacteristic({ measuredValue: 15, specMin: 10, specMax: 14 }),
      ).toBe(false);
    });
  });

  describe('deriveInspectionResult', () => {
    it('returns PASS when all required pass', () => {
      expect(
        deriveInspectionResult([
          { passFail: true, isRequired: true },
          { passFail: true, isRequired: false },
        ]),
      ).toBe(NSQuality.EInspectionResult.PASS);
    });

    it('returns FAIL when required characteristic fails', () => {
      expect(
        deriveInspectionResult([{ passFail: false, isRequired: true }]),
      ).toBe(NSQuality.EInspectionResult.FAIL);
    });

    it('returns CONDITIONAL when optional fails', () => {
      expect(
        deriveInspectionResult([
          { passFail: true, isRequired: true },
          { passFail: false, isRequired: false },
        ]),
      ).toBe(NSQuality.EInspectionResult.CONDITIONAL);
    });
  });

  describe('assertBatchCanStartInspection', () => {
    it('allows COMPLETED + QC_PENDING', () => {
      expect(() =>
        assertBatchCanStartInspection({
          batchStatus: 'COMPLETED' as any,
          qcStatus: NSQuality.EQcStatus.QC_PENDING,
        }),
      ).not.toThrow();
    });

    it('rejects RUNNING batch', () => {
      expect(() =>
        assertBatchCanStartInspection({
          batchStatus: 'RUNNING' as any,
          qcStatus: NSQuality.EQcStatus.QC_PENDING,
        }),
      ).toThrow(/COMPLETED batch/);
    });
  });

  describe('assertCanCloseWithQc', () => {
    it.each([NSQuality.EQcStatus.QC_PASSED, NSQuality.EQcStatus.RELEASED])(
      'allows %s',
      (qcStatus) => {
        expect(() => assertCanCloseWithQc({ qcStatus })).not.toThrow();
      },
    );

    it('rejects QC_PENDING', () => {
      expect(() =>
        assertCanCloseWithQc({ qcStatus: NSQuality.EQcStatus.QC_PENDING }),
      ).toThrow(/QC must be passed/);
    });
  });

  describe('mapInspectionResultToBatchQc', () => {
    it('maps PASS and CONDITIONAL to QC_PASSED', () => {
      expect(
        mapInspectionResultToBatchQc(NSQuality.EInspectionResult.PASS),
      ).toBe(NSQuality.EQcStatus.QC_PASSED);
      expect(
        mapInspectionResultToBatchQc(NSQuality.EInspectionResult.CONDITIONAL),
      ).toBe(NSQuality.EQcStatus.QC_PASSED);
    });

    it('maps FAIL to QC_FAILED', () => {
      expect(
        mapInspectionResultToBatchQc(NSQuality.EInspectionResult.FAIL),
      ).toBe(NSQuality.EQcStatus.QC_FAILED);
    });
  });

  describe('batchQcAfterDisposition', () => {
    it('maps REWORK back to QC_PENDING', () => {
      expect(batchQcAfterDisposition(NSQuality.EDisposition.REWORK)).toBe(
        NSQuality.EQcStatus.QC_PENDING,
      );
    });

    it('maps DEVIATION to QC_PASSED', () => {
      expect(batchQcAfterDisposition(NSQuality.EDisposition.DEVIATION)).toBe(
        NSQuality.EQcStatus.QC_PASSED,
      );
    });
  });

  describe('assertCanCompleteInspection', () => {
    it('requires IN_PROGRESS', () => {
      expect(() =>
        assertCanCompleteInspection(NSQuality.EInspectionStatus.DRAFT),
      ).toThrow(/IN_PROGRESS/);
    });
  });

  describe('assertCanReleaseFinishedGood', () => {
    it('allows QC_PASSED', () => {
      expect(() =>
        assertCanReleaseFinishedGood(NSQuality.EQcStatus.QC_PASSED),
      ).not.toThrow();
    });
  });

  describe('assertCanDisposition', () => {
    it('requires note for DEVIATION', () => {
      expect(() =>
        assertCanDisposition({
          disposition: NSQuality.EDisposition.DEVIATION,
          dispositionStatus: NSQuality.EDispositionStatus.PENDING,
          note: '',
        }),
      ).toThrow(/note is required/);
    });
  });
});
