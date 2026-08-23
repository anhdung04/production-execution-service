import { NSApproval } from '~/common/enums';
import {
  assertCanCancelApproval,
  assertCanDecideApproval,
  assertPrincipalCanDecide,
  requiredScopeForApprovalType,
} from './approval-lifecycle';

describe('approval-lifecycle', () => {
  describe('assertCanDecideApproval', () => {
    it('allows PENDING', () => {
      expect(() =>
        assertCanDecideApproval(NSApproval.EStatus.PENDING),
      ).not.toThrow();
    });

    it('rejects APPROVED', () => {
      expect(() =>
        assertCanDecideApproval(NSApproval.EStatus.APPROVED),
      ).toThrow(/PENDING/);
    });
  });

  describe('requiredScopeForApprovalType', () => {
    it('maps material request to material:approve', () => {
      expect(
        requiredScopeForApprovalType(NSApproval.EType.MATERIAL_REQUEST),
      ).toBe('material:approve');
    });
  });

  describe('assertPrincipalCanDecide', () => {
    it('allows matching scope', () => {
      expect(() =>
        assertPrincipalCanDecide(
          ['material:approve'],
          NSApproval.EType.MATERIAL_REQUEST,
        ),
      ).not.toThrow();
    });

    it('allows generic approval:decide', () => {
      expect(() =>
        assertPrincipalCanDecide(
          ['approval:decide'],
          NSApproval.EType.NC_DISPOSITION,
        ),
      ).not.toThrow();
    });

    it('rejects missing scope', () => {
      expect(() =>
        assertPrincipalCanDecide(
          ['material:read'],
          NSApproval.EType.MATERIAL_REQUEST,
        ),
      ).toThrow(/Missing scope/);
    });
  });

  describe('assertCanCancelApproval', () => {
    it('requires PENDING', () => {
      expect(() =>
        assertCanCancelApproval(NSApproval.EStatus.PENDING),
      ).not.toThrow();
    });
  });
});
