import { Injectable } from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import {
  BatchEntity,
  MaterialTransactionEntity,
  MaterialTransactionRepo,
  ProductionOrderEntity,
} from '~/domains/primary';
import {
  ErpMaterialTransactionItemDto,
  ErpPullMaterialTransactionsQueryDto,
  ErpPullMaterialTransactionsResponseDto,
} from './dto/erp-material-transaction.dto';

const DEFAULT_LIMIT = 100;

@Injectable()
export class ErpMaterialTransactionService {
  constructor(
    @InjectRepo(MaterialTransactionRepo)
    private readonly materialTransactionRepo: MaterialTransactionRepo,
  ) {}

  async pull(
    query: ErpPullMaterialTransactionsQueryDto,
  ): Promise<ErpPullMaterialTransactionsResponseDto> {
    const limit = query.limit ?? DEFAULT_LIMIT;

    const qb = this.materialTransactionRepo
      .createQueryBuilder('txn')
      .innerJoin(
        ProductionOrderEntity,
        'po',
        'po.id = txn.productionOrderId',
      )
      .innerJoin(BatchEntity, 'batch', 'batch.id = txn.batchId')
      .select([
        'txn.id AS id',
        'txn.externalId AS "externalId"',
        'po.orderNo AS "orderNo"',
        'batch.batchNumber AS "batchNumber"',
        'txn.itemCode AS "itemCode"',
        'txn.transactionType AS "transactionType"',
        'txn.qty AS qty',
        'txn.uom AS uom',
        'txn.lotNumber AS "lotNumber"',
        'txn.consumedAt AS "consumedAt"',
        'txn.createdDate AS "createdDate"',
      ]);

    if (query.orderNo) {
      qb.andWhere('po.orderNo = :orderNo', { orderNo: query.orderNo });
    }

    if (query.transactionType) {
      qb.andWhere('txn.transactionType = :transactionType', {
        transactionType: query.transactionType,
      });
    }

    if (query.from) {
      qb.andWhere('txn.consumedAt >= :from', {
        from: new Date(query.from),
      });
    }

    if (query.to) {
      qb.andWhere('txn.consumedAt <= :to', {
        to: new Date(query.to),
      });
    }

    if (query.sinceId) {
      const cursor = await this.materialTransactionRepo.findOne({
        where: { id: query.sinceId },
      });
      if (!cursor) {
        throw new BusinessException(
          `sinceId "${query.sinceId}" not found`,
        );
      }
      qb.andWhere(
        '(txn.createdDate > :cursorDate OR (txn.createdDate = :cursorDate AND txn.id > :sinceId))',
        {
          cursorDate: cursor.createdDate,
          sinceId: query.sinceId,
        },
      );
    }

    qb.orderBy('txn.createdDate', 'ASC')
      .addOrderBy('txn.id', 'ASC')
      .take(limit);

    const rows = await qb.getRawMany<RawTxnRow>();

    const items: ErpMaterialTransactionItemDto[] = rows.map((row) => ({
      id: row.id,
      externalId: row.externalId,
      orderNo: row.orderNo,
      batchNumber: row.batchNumber,
      itemCode: row.itemCode,
      transactionType: row.transactionType,
      qty: Number(row.qty),
      uom: row.uom,
      lotNumber: row.lotNumber ?? null,
      consumedAt: toIso(row.consumedAt),
      createdDate: toIso(row.createdDate),
    }));

    return {
      count: items.length,
      nextSinceId: items.length > 0 ? items[items.length - 1].id : null,
      items,
    };
  }
}

interface RawTxnRow {
  id: string;
  externalId: string;
  orderNo: string;
  batchNumber: string;
  itemCode: string;
  transactionType: MaterialTransactionEntity['transactionType'];
  qty: string | number;
  uom: string;
  lotNumber: string | null;
  consumedAt: Date | string;
  createdDate: Date | string;
}

function toIso(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}
