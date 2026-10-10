import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { NSOutbox } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { OutboxMessageEntity } from './outbox-message.entity';

export interface OutboxListFilter {
  status?: NSOutbox.EStatus;
  eventType?: string;
  aggregateId?: string;
  pageIndex: number;
  pageSize: number;
}

@DefEntityRepository(OutboxMessageEntity)
export class OutboxMessageRepo extends PrimaryRepo<OutboxMessageEntity> {
  async claimAvailable(
    limit: number,
    maxAttempts: number,
    leaseMs: number,
    lockToken: string,
  ): Promise<OutboxMessageEntity[]> {
    const raw = await this.query(
      `
        WITH candidates AS (
          SELECT "id"
          FROM "outbox_message"
          WHERE (
            "status" = $1
            OR (
              "status" = $2
              AND ("nextAttemptAt" IS NULL OR "nextAttemptAt" <= NOW())
            )
            OR (
              "status" = $3
              AND "lockedAt" <= NOW() - ($4 * INTERVAL '1 millisecond')
            )
          )
          AND "attempts" < $5
          ORDER BY "createdDate" ASC
          FOR UPDATE SKIP LOCKED
          LIMIT $6
        )
        UPDATE "outbox_message" AS message
        SET
          "status" = $3,
          "attempts" = message."attempts" + 1,
          "lockedAt" = NOW(),
          "lockToken" = $7,
          "nextAttemptAt" = NULL,
          "updatedDate" = NOW(),
          "lockVersion" = message."lockVersion" + 1
        FROM candidates
        WHERE message."id" = candidates."id"
        RETURNING message.*
      `,
      [
        NSOutbox.EStatus.PENDING,
        NSOutbox.EStatus.RETRY,
        NSOutbox.EStatus.PROCESSING,
        leaseMs,
        maxAttempts,
        limit,
        lockToken,
      ],
    );

    const rows =
      Array.isArray(raw) && raw.length === 2 && Array.isArray(raw[0])
        ? raw[0]
        : Array.isArray(raw)
          ? raw
          : [];

    return rows as OutboxMessageEntity[];
  }

  async deadLetterExpiredLeases(
    maxAttempts: number,
    leaseMs: number,
  ): Promise<number> {
    const result = await this.createQueryBuilder()
      .update(OutboxMessageEntity)
      .set({
        status: NSOutbox.EStatus.DEAD_LETTER,
        deadLetteredAt: () => 'NOW()',
        processedAt: () => 'NOW()',
        lockedAt: null,
        lockToken: null,
        nextAttemptAt: null,
        lastError: 'Worker lease expired after the maximum number of attempts',
      })
      .where('status = :status', { status: NSOutbox.EStatus.PROCESSING })
      .andWhere('attempts >= :maxAttempts', { maxAttempts })
      .andWhere(
        '"lockedAt" <= NOW() - (:leaseMs * INTERVAL \'1 millisecond\')',
        { leaseMs },
      )
      .execute();

    return result.affected ?? 0;
  }

  async markSent(id: string, lockToken: string): Promise<boolean> {
    const result = await this.createQueryBuilder()
      .update(OutboxMessageEntity)
      .set({
        status: NSOutbox.EStatus.SENT,
        lastError: null,
        processedAt: () => 'NOW()',
        nextAttemptAt: null,
        lockedAt: null,
        lockToken: null,
        deadLetteredAt: null,
      })
      .where('id = :id', { id })
      .andWhere('status = :status', { status: NSOutbox.EStatus.PROCESSING })
      .andWhere('"lockToken" = :lockToken', { lockToken })
      .execute();

    return result.affected === 1;
  }

  async markFailed(
    id: string,
    lockToken: string,
    lastError: string,
    nextAttemptAt: Date | null,
    deadLetter: boolean,
  ): Promise<boolean> {
    const result = await this.createQueryBuilder()
      .update(OutboxMessageEntity)
      .set({
        status: deadLetter
          ? NSOutbox.EStatus.DEAD_LETTER
          : NSOutbox.EStatus.RETRY,
        lastError,
        processedAt: deadLetter ? () => 'NOW()' : null,
        nextAttemptAt,
        lockedAt: null,
        lockToken: null,
        deadLetteredAt: deadLetter ? () => 'NOW()' : null,
      })
      .where('id = :id', { id })
      .andWhere('status = :status', { status: NSOutbox.EStatus.PROCESSING })
      .andWhere('"lockToken" = :lockToken', { lockToken })
      .execute();

    return result.affected === 1;
  }

  async retryFailed(id: string): Promise<boolean> {
    const result = await this.createQueryBuilder()
      .update(OutboxMessageEntity)
      .set({
        status: NSOutbox.EStatus.RETRY,
        attempts: 0,
        lastError: null,
        processedAt: null,
        nextAttemptAt: () => 'NOW()',
        lockedAt: null,
        lockToken: null,
        deadLetteredAt: null,
      })
      .where('id = :id', { id })
      .andWhere('status IN (:...statuses)', {
        statuses: [
          NSOutbox.EStatus.FAILED,
          NSOutbox.EStatus.RETRY,
          NSOutbox.EStatus.DEAD_LETTER,
        ],
      })
      .execute();

    return result.affected === 1;
  }

  async listOperational(
    filter: OutboxListFilter,
  ): Promise<[OutboxMessageEntity[], number]> {
    const qb = this.createQueryBuilder('message');
    if (filter.status) {
      qb.andWhere('message.status = :status', { status: filter.status });
    }
    if (filter.eventType) {
      qb.andWhere('message.eventType = :eventType', {
        eventType: filter.eventType,
      });
    }
    if (filter.aggregateId) {
      qb.andWhere('message.aggregateId = :aggregateId', {
        aggregateId: filter.aggregateId,
      });
    }

    return qb
      .orderBy('message.createdDate', 'DESC')
      .skip((filter.pageIndex - 1) * filter.pageSize)
      .take(filter.pageSize)
      .getManyAndCount();
  }
}
