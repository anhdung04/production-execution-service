export namespace NSOutbox {
  export enum EStatus {
    PENDING = 'PENDING',
    SENT = 'SENT',
    FAILED = 'FAILED',
  }

  export enum EEventType {
    PRODUCTION_ORDER_RELEASED = 'ProductionOrderReleased',
  }

  export enum EAggregateType {
    PRODUCTION_ORDER = 'ProductionOrder',
  }
}
