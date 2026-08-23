export namespace NSQuality {
  export enum EQcStatus {
    NONE = 'NONE',
    QC_PENDING = 'QC_PENDING',
    QC_PASSED = 'QC_PASSED',
    QC_FAILED = 'QC_FAILED',
    RELEASED = 'RELEASED',
  }

  export enum EPlanStatus {
    DRAFT = 'DRAFT',
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
  }

  export enum EInspectionStatus {
    DRAFT = 'DRAFT',
    IN_PROGRESS = 'IN_PROGRESS',
    COMPLETED = 'COMPLETED',
    CANCELLED = 'CANCELLED',
  }

  export enum EInspectionResult {
    PASS = 'PASS',
    FAIL = 'FAIL',
    CONDITIONAL = 'CONDITIONAL',
  }

  export enum EHoldStatus {
    ACTIVE = 'ACTIVE',
    RELEASED = 'RELEASED',
  }

  export enum EDisposition {
    PENDING = 'PENDING',
    SCRAP = 'SCRAP',
    REWORK = 'REWORK',
    DEVIATION = 'DEVIATION',
  }

  export enum EDispositionStatus {
    PENDING = 'PENDING',
    APPROVED = 'APPROVED',
    REJECTED = 'REJECTED',
  }
}
