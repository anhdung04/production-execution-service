import { NSOutbox } from '~/common/enums';
import { OutboxMessageEntity, OutboxMessageRepo } from '~/domains/primary';
import { RabbitMqService } from '~/modules/@share/rabbitmq/rabbitmq.service';
import { OutboxPublisherService } from './outbox-publisher.service';
import { ScadaDispatchService } from './scada-dispatch.service';

describe('OutboxPublisherService', () => {
  beforeAll(() => {
    const env = process.env as Record<string, string | undefined>;
    env.DB_PRIMARY_SYNCHRONIZE = 'false';
    env.DB_PRIMARY_SSL = 'false';
    env.DB_PRIMARY_SSL_REJECT_UNAUTHORIZED = 'true';
    env.SQS_ENABLED = 'false';
  });

  const message = (attempts: number): OutboxMessageEntity => ({
    id: '9ae754e7-c3df-4cf8-b766-d362664230ba',
    eventType: NSOutbox.EEventType.PRODUCTION_ORDER_RELEASED,
    aggregateType: NSOutbox.EAggregateType.PRODUCTION_ORDER,
    aggregateId: '594bca02-e2e1-4642-8a6e-b52c37285411',
    payload: { orderId: '594bca02-e2e1-4642-8a6e-b52c37285411' },
    status: NSOutbox.EStatus.PROCESSING,
    attempts,
  });

  function createService(options?: { dispatchError?: Error }) {
    const repo = {
      deadLetterExpiredLeases: jest.fn().mockResolvedValue(0),
      claimAvailable: jest.fn(),
      markSent: jest.fn().mockResolvedValue(true),
      markFailed: jest.fn().mockResolvedValue(true),
    };
    const rabbitMq = {
      isEnabled: jest.fn().mockReturnValue(false),
    };
    const scadaDispatch = {
      dispatchFromPayload: options?.dispatchError
        ? jest.fn().mockRejectedValue(options.dispatchError)
        : jest.fn().mockResolvedValue(undefined),
    };

    return {
      repo,
      service: new OutboxPublisherService(
        repo as unknown as OutboxMessageRepo,
        rabbitMq as unknown as RabbitMqService,
        scadaDispatch as unknown as ScadaDispatchService,
      ),
    };
  }

  afterEach(() => {
    delete (process.env as Record<string, string | undefined>)
      .OUTBOX_MAX_ATTEMPTS;
    jest.clearAllMocks();
  });

  it('marks a successfully dispatched message as sent', async () => {
    const { repo, service } = createService();
    repo.claimAvailable.mockResolvedValue([message(1)]);

    const result = await service.processPending(1);

    expect(result.sent).toBe(1);
    expect(result.failed).toBe(0);
    expect(repo.markSent).toHaveBeenCalledTimes(1);
  });

  it('schedules a failed message for retry before max attempts', async () => {
    const { repo, service } = createService({
      dispatchError: new Error('SCADA unavailable'),
    });
    repo.claimAvailable.mockResolvedValue([message(1)]);

    const result = await service.processPending(1);

    expect(result.retried).toBe(1);
    expect(result.deadLettered).toBe(0);
    expect(repo.markFailed).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      'SCADA unavailable',
      expect.any(Date),
      false,
    );
  });

  it('dead-letters a failed message at max attempts', async () => {
    (
      process.env as Record<string, string | undefined>
    ).OUTBOX_MAX_ATTEMPTS = '2';
    const { repo, service } = createService({
      dispatchError: new Error('SCADA unavailable'),
    });
    repo.claimAvailable.mockResolvedValue([message(2)]);

    const result = await service.processPending(1);

    expect(result.deadLettered).toBe(1);
    expect(repo.markFailed).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      'SCADA unavailable',
      null,
      true,
    );
  });
});
