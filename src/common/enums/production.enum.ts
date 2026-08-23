export namespace NSProduction {
  export enum EOrderStatus {
    DRAFT = "DRAFT",
    RELEASED = "RELEASED",
    IN_PROGRESS = "IN_PROGRESS",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED",
  }

  export enum EBatchStatus {
    PLANNED = "PLANNED",
    READY = "READY",
    DISPATCHED = "DISPATCHED",
    RUNNING = "RUNNING",
    PAUSED = "PAUSED",
    HOLD = "HOLD",
    COMPLETED = "COMPLETED",
    CLOSED = "CLOSED",
    CANCELLED = "CANCELLED",
  }

  export enum EScheduleStatus {
    CONFIRMED = "CONFIRMED",
    RELEASED = "RELEASED",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED",
  }

  export enum ELineType {
    ING = "ING", //ingredient
    PRO = "PRO", //product
    BY_PRO = "BY_PRO", //by-product
  }

  export enum ETransactionType {
    WIP_ISSUE = "WIP_ISSUE",
    WIP_ISSUE_RETURN = "WIP_ISSUE_RETURN",
    WIP_COMPLETION = "WIP_COMPLETION",
    WIP_COMPLETION_RETURN = "WIP_COMPLETION_RETURN",
    BYPRODUCT_COMPLETION = "BYPRODUCT_COMPLETION",
    BYPRODUCT_COMPLETION_RETURN = "BYPRODUCT_COMPLETION_RETURN",
  }

  export enum EDispatchStatus {
    PENDING = "PENDING",
    SENT = "SENT",
    FAILED = "FAILED",
  }
}
