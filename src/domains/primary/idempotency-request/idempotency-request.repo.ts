import { ConflictException } from '@nestjs/common';
import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { PrimaryRepo } from '../primary-base.repo';
import { IdempotencyRequestEntity } from './idempotency-request.entity';

export type IdempotencyReservation<TResponse> =
  | { isNew: true; id: string }
  | { isNew: false; response: TResponse };

export interface ReserveIdempotencyRequest {
  sourceSystem: string;
  operation: string;
  externalId: string;
  requestHash: string;
}

@DefEntityRepository(IdempotencyRequestEntity)
export class IdempotencyRequestRepo extends PrimaryRepo<IdempotencyRequestEntity> {
  async reserve<TResponse>(
    request: ReserveIdempotencyRequest,
  ): Promise<IdempotencyReservation<TResponse>> {
    const result = await this.createQueryBuilder()
      .insert()
      .into(IdempotencyRequestEntity)
      .values({ ...request, response: null })
      .orIgnore()
      .returning('id')
      .execute();

    const inserted = (result.raw as Array<{ id: string }>)[0];
    if (inserted?.id) {
      return { isNew: true, id: inserted.id };
    }

    const existing = await this.findOne({
      where: {
        sourceSystem: request.sourceSystem,
        operation: request.operation,
        externalId: request.externalId,
      },
    });
    if (!existing) {
      throw new BusinessException(
        `Unable to resolve idempotency key "${request.externalId}"`,
      );
    }
    if (existing.requestHash !== request.requestHash) {
      throw new ConflictException(
        `Idempotency key "${request.externalId}" was already used with a different payload`,
      );
    }
    if (!existing.response) {
      throw new ConflictException(
        `Idempotency key "${request.externalId}" is still processing`,
      );
    }

    return {
      isNew: false,
      response: existing.response as TResponse,
    };
  }

  async complete<TResponse extends object>(
    id: string,
    response: TResponse,
  ): Promise<void> {
    const result = await this.update(id, {
      response: response as Record<string, unknown>,
    });
    if (result.affected !== 1) {
      throw new BusinessException(
        `Unable to complete idempotency request "${id}"`,
      );
    }
  }
}
