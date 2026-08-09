export namespace NSOutbox {
  export enum EStatus {
    PENDING = 'PENDING',
    PROCESSING = 'PROCESSING',
    RETRY = 'RETRY',
    SENT = 'SENT',
    FAILED = 'FAILED',
    DEAD_LETTER = 'DEAD_LETTER',
  }

  export enum EEventType {
    PRODUCTION_ORDER_RELEASED = 'ProductionOrderReleased',
  }

  export enum EAggregateType {
    PRODUCTION_ORDER = 'ProductionOrder',
  }
}
