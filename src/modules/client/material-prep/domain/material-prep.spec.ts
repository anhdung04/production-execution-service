import { NSMaterial, NSProduction } from '~/common/enums';
import {
  assertAllocateQty,
  assertCanCloseRequest,
  assertCanRequestQty,
  assertConsumeWithinIssued,
  assertIssueQty,
  assertOrderCanCreateMaterialRequest,
  assertRequestTransition,
  assertReturnQty,
  isLineFullyIssued,
  netIssued,
  shouldAutoCloseRequest,
} from './material-prep';

describe('material-prep domain', () => {
  describe('assertRequestTransition', () => {
    it('allows DRAFT → SUBMITTED and CANCELLED', () => {
      expect(() =>
        assertRequestTransition(
          NSMaterial.EMaterialRequestStatus.DRAFT,
          NSMaterial.EMaterialRequestStatus.SUBMITTED,
        ),
      ).not.toThrow();
      expect(() =>
        assertRequestTransition(
          NSMaterial.EMaterialRequestStatus.DRAFT,
          NSMaterial.EMaterialRequestStatus.CANCELLED,
        ),
      ).not.toThrow();
    });

    it('rejects APPROVED → CANCELLED', () => {
      expect(() =>
        assertRequestTransition(
          NSMaterial.EMaterialRequestStatus.APPROVED,
          NSMaterial.EMaterialRequestStatus.CANCELLED,
        ),
      ).toThrow('cannot transition');
    });
  });

  describe('assertOrderCanCreateMaterialRequest', () => {
    it('allows DRAFT, RELEASED, IN_PROGRESS', () => {
      for (const status of [
        NSProduction.EOrderStatus.DRAFT,
        NSProduction.EOrderStatus.RELEASED,
        NSProduction.EOrderStatus.IN_PROGRESS,
      ]) {
        expect(() =>
          assertOrderCanCreateMaterialRequest(status),
        ).not.toThrow();
      }
    });

    it('rejects COMPLETED and CANCELLED', () => {
      expect(() =>
        assertOrderCanCreateMaterialRequest(
          NSProduction.EOrderStatus.COMPLETED,
        ),
      ).toThrow();
      expect(() =>
        assertOrderCanCreateMaterialRequest(
          NSProduction.EOrderStatus.CANCELLED,
        ),
      ).toThrow();
    });
  });

  describe('qty asserts', () => {
    it('assertCanRequestQty allows up to remaining plan', () => {
      expect(() => assertCanRequestQty(100, 40, 60)).not.toThrow();
      expect(() => assertCanRequestQty(100, 40, 61)).toThrow(
        'exceeds remaining plan',
      );
    });

    it('assertAllocateQty enforces request remaining', () => {
      expect(() => assertAllocateQty(100, 70, 30)).not.toThrow();
      expect(() => assertAllocateQty(100, 70, 31)).toThrow(
        'exceeds remaining request',
      );
    });

    it('assertIssueQty enforces allocated remaining', () => {
      expect(() => assertIssueQty(50, 20, 30)).not.toThrow();
      expect(() => assertIssueQty(50, 20, 31)).toThrow(
        'exceeds remaining allocated',
      );
    });

    it('assertReturnQty blocks below consumed', () => {
      expect(() => assertReturnQty(100, 10, 20, 70)).not.toThrow();
      expect(() => assertReturnQty(100, 10, 25, 70)).toThrow(
        'Cannot return below consumed',
      );
      expect(() => assertReturnQty(100, 10, 95)).toThrow(
        'exceeds returnable',
      );
    });

    it('assertConsumeWithinIssued gates by net issued', () => {
      expect(() => assertConsumeWithinIssued(100, 20, 30, 50)).not.toThrow();
      expect(() => assertConsumeWithinIssued(100, 20, 30, 51)).toThrow(
        'exceeds net issued remaining',
      );
    });
  });

  describe('netIssued and close helpers', () => {
    it('computes net issued', () => {
      expect(netIssued(100, 25)).toBe(75);
    });

    it('detects fully issued lines and auto-close', () => {
      expect(isLineFullyIssued(100, 100)).toBe(true);
      expect(isLineFullyIssued(100, 99)).toBe(false);
      expect(
        shouldAutoCloseRequest([
          { requestQty: 10, issuedQty: 10 },
          { requestQty: 5, issuedQty: 5 },
        ]),
      ).toBe(true);
      expect(
        shouldAutoCloseRequest([
          { requestQty: 10, issuedQty: 10 },
          { requestQty: 5, issuedQty: 4 },
        ]),
      ).toBe(false);
    });

    it('assertCanCloseRequest requires APPROVED without reserved', () => {
      expect(() =>
        assertCanCloseRequest(
          NSMaterial.EMaterialRequestStatus.APPROVED,
          false,
        ),
      ).not.toThrow();
      expect(() =>
        assertCanCloseRequest(
          NSMaterial.EMaterialRequestStatus.APPROVED,
          true,
        ),
      ).toThrow('RESERVED allocations remain');
    });
  });
});
