export const RABBITMQ_QUEUE_PRODUCTION_EVENTS =
  'mes.production.events';

export interface ProductionOutboxQueueMessage {
  outboxMessageId: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  payload: Record<string, unknown>;
  publishedAt: string;
}
