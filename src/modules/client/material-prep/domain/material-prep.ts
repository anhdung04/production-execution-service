import { BusinessException } from '~/@systems/exceptions';
import { NSMaterial, NSProduction } from '~/common/enums';

const REQUEST_TRANSITIONS: Record<
  NSMaterial.EMaterialRequestStatus,
  NSMaterial.EMaterialRequestStatus[]
> = {
  [NSMaterial.EMaterialRequestStatus.DRAFT]: [
    NSMaterial.EMaterialRequestStatus.SUBMITTED,
    NSMaterial.EMaterialRequestStatus.CANCELLED,
  ],
  [NSMaterial.EMaterialRequestStatus.SUBMITTED]: [
    NSMaterial.EMaterialRequestStatus.APPROVED,
    NSMaterial.EMaterialRequestStatus.CANCELLED,
  ],
  [NSMaterial.EMaterialRequestStatus.APPROVED]: [
    NSMaterial.EMaterialRequestStatus.CLOSED,
  ],
  [NSMaterial.EMaterialRequestStatus.CLOSED]: [],
  [NSMaterial.EMaterialRequestStatus.CANCELLED]: [],
};

const REQUESTABLE_ORDER_STATUSES: NSProduction.EOrderStatus[] = [
  NSProduction.EOrderStatus.DRAFT,
  NSProduction.EOrderStatus.RELEASED,
  NSProduction.EOrderStatus.IN_PROGRESS,
];

export function netIssued(issuedQty: number, returnedQty: number): number {
  return Number(issuedQty) - Number(returnedQty);
}

export function assertRequestTransition(
  from: NSMaterial.EMaterialRequestStatus,
  to: NSMaterial.EMaterialRequestStatus,
): void {
  if (!REQUEST_TRANSITIONS[from].includes(to)) {
    throw new BusinessException(
      `Material request cannot transition from "${from}" to "${to}"`,
    );
  }
}

export function assertOrderCanCreateMaterialRequest(
  status: NSProduction.EOrderStatus,
): void {
  if (!REQUESTABLE_ORDER_STATUSES.includes(status)) {
    throw new BusinessException(
      `Production order cannot create material request from status "${status}"`,
    );
  }
}

export function assertCanRequestQty(
  planQty: number,
  currentRequestedAcrossOpenRequests: number,
  newRequestQty: number,
): void {
  if (newRequestQty <= 0) {
    throw new BusinessException('Request qty must be > 0');
  }
  const remaining =
    Number(planQty) - Number(currentRequestedAcrossOpenRequests);
  if (Number(newRequestQty) > remaining + 1e-9) {
    throw new BusinessException(
      `Request qty ${newRequestQty} exceeds remaining plan qty ${remaining}`,
    );
  }
}

export function assertAllocateQty(
  requestQty: number,
  allocatedQty: number,
  allocateQty: number,
): void {
  if (allocateQty <= 0) {
    throw new BusinessException('Allocate qty must be > 0');
  }
  const remaining = Number(requestQty) - Number(allocatedQty);
  if (Number(allocateQty) > remaining + 1e-9) {
    throw new BusinessException(
      `Allocate qty ${allocateQty} exceeds remaining request qty ${remaining}`,
    );
  }
}

export function assertIssueQty(
  allocatedQty: number,
  issuedQty: number,
  issueQty: number,
): void {
  if (issueQty <= 0) {
    throw new BusinessException('Issue qty must be > 0');
  }
  const remaining = Number(allocatedQty) - Number(issuedQty);
  if (Number(issueQty) > remaining + 1e-9) {
    throw new BusinessException(
      `Issue qty ${issueQty} exceeds remaining allocated qty ${remaining}`,
    );
  }
}

export function assertReturnQty(
  issuedQty: number,
  returnedQty: number,
  returnQty: number,
  actualQty = 0,
): void {
  if (returnQty <= 0) {
    throw new BusinessException('Return qty must be > 0');
  }
  const remainingReturnable = Number(issuedQty) - Number(returnedQty);
  if (Number(returnQty) > remainingReturnable + 1e-9) {
    throw new BusinessException(
      `Return qty ${returnQty} exceeds returnable qty ${remainingReturnable}`,
    );
  }
  const nextNet = netIssued(issuedQty, Number(returnedQty) + Number(returnQty));
  if (nextNet + 1e-9 < Number(actualQty)) {
    throw new BusinessException(
      `Cannot return below consumed qty: net issued would be ${nextNet}, actual is ${actualQty}`,
    );
  }
}

export function assertConsumeWithinIssued(
  issuedQty: number,
  returnedQty: number,
  actualQty: number,
  consumeQty: number,
): void {
  if (consumeQty <= 0) {
    throw new BusinessException('Consumption qty must be > 0');
  }
  const remaining = netIssued(issuedQty, returnedQty) - Number(actualQty);
  if (Number(consumeQty) > remaining + 1e-9) {
    throw new BusinessException(
      `Consumption qty ${consumeQty} exceeds net issued remaining ${remaining}`,
    );
  }
}

export function isLineFullyIssued(
  requestQty: number,
  issuedQty: number,
): boolean {
  return Number(issuedQty) + 1e-9 >= Number(requestQty);
}

export function shouldAutoCloseRequest(
  lines: Array<{ requestQty: number; issuedQty: number }>,
): boolean {
  if (lines.length === 0) {
    return false;
  }
  return lines.every((line) =>
    isLineFullyIssued(line.requestQty, line.issuedQty),
  );
}

export function assertCanCloseRequest(
  status: NSMaterial.EMaterialRequestStatus,
  hasReservedAllocations: boolean,
): void {
  assertRequestTransition(status, NSMaterial.EMaterialRequestStatus.CLOSED);
  if (hasReservedAllocations) {
    throw new BusinessException(
      'Cannot close material request while RESERVED allocations remain',
    );
  }
}
