import { BusinessException } from '~/@systems/exceptions';
import { NSApproval } from '~/common/enums';

export function assertCanDecideApproval(
  status: NSApproval.EStatus,
): void {
  if (status !== NSApproval.EStatus.PENDING) {
    throw new BusinessException(
      `Approval can only be decided from PENDING (got "${status}")`,
    );
  }
}

export function assertCanCancelApproval(
  status: NSApproval.EStatus,
): void {
  if (status !== NSApproval.EStatus.PENDING) {
    throw new BusinessException(
      `Approval can only be cancelled from PENDING (got "${status}")`,
    );
  }
}

export function requiredScopeForApprovalType(
  type: NSApproval.EType,
): string {
  switch (type) {
    case NSApproval.EType.MATERIAL_REQUEST:
      return 'material:approve';
    case NSApproval.EType.RECIPE_ACTIVATION:
      return 'recipe:approve';
    case NSApproval.EType.NC_DISPOSITION:
      return 'quality:approve';
    case NSApproval.EType.BATCH_RECONCILE_OVERRIDE:
      return 'production:approve';
    default:
      return 'approval:decide';
  }
}

export function assertPrincipalCanDecide(
  scopes: string[],
  approvalType: NSApproval.EType,
): void {
  const required = requiredScopeForApprovalType(approvalType);
  if (!scopes.includes(required) && !scopes.includes('approval:decide')) {
    throw new BusinessException(
      `Missing scope "${required}" to decide ${approvalType} approval`,
    );
  }
}
