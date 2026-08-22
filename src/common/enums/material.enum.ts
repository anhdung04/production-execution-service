export namespace NSMaterial {
  export enum EMaterialRequestStatus {
    DRAFT = 'DRAFT',
    SUBMITTED = 'SUBMITTED',
    APPROVED = 'APPROVED',
    CLOSED = 'CLOSED',
    CANCELLED = 'CANCELLED',
  }

  export enum EMaterialAllocationStatus {
    RESERVED = 'RESERVED',
    ISSUED = 'ISSUED',
    CANCELLED = 'CANCELLED',
  }

  export enum EInventoryLotStatus {
    AVAILABLE = 'AVAILABLE',
    HOLD = 'HOLD',
    EXPIRED = 'EXPIRED',
    BLOCKED = 'BLOCKED',
  }
}
