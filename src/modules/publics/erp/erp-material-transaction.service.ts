import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSAudit, NSErp } from '~/common/enums';
import {
  AuditEventRepo,
  BatchEntity,
  MaterialTransactionEntity,
  MaterialTransactionRepo,
  ProductionOrderEntity,
} from '~/domains/primary';
import {
  pullableExportStatuses,
} from './domain/erp-export-lifecycle';
import {
  ErpAckMaterialTransactionsDto,
  ErpFailMaterialTransactionsDto,
  ErpMaterialTransactionItemDto,
  ErpMaterialTransactionMutationResponseDto,
  ErpMaterialTransactionMutationResultDto,
  ErpPullMaterialTransactionsQueryDto,
  ErpPullMaterialTransactionsResponseDto,
  ErpReconcileMaterialTransactionsDto,
  ErpRetryMaterialTransactionsDto,
} from './dto/erp-material-transaction.dto';

const DEFAULT_LIMIT = 100;

@Injectable()
export class ErpMaterialTransactionService {
  constructor(
    @InjectRepo(MaterialTransactionRepo)
    private readonly materialTransactionRepo: MaterialTransactionRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
  ) {}

  @DefTransaction()
  async pull(
    query: ErpPullMaterialTransactionsQueryDto,
  ): Promise<ErpPullMaterialTransactionsResponseDto> {
    const limit = query.limit ?? DEFAULT_LIMIT;
    const claim = query.claim !== false;
    const exportStatuses = query.exportStatus
      ? [query.exportStatus]
      : pullableExportStatuses(claim);

    const qb = this.buildPullQuery(exportStatuses);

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
    let items = rows.map((row) => this.toItemDto(row));

    if (claim && items.length > 0) {
      const claimed = await this.materialTransactionRepo.claimForExport(
        items.map((item) => item.id),
      );
      const claimedIds = new Set(claimed.map((row) => row.id!));
      items = items
        .filter((item) => claimedIds.has(item.id))
        .map((item) => ({
          ...item,
          exportStatus: NSErp.EMaterialTransactionExportStatus.EXPORTED,
          exportedAt: toIso(new Date()),
        }));

      for (const row of claimed) {
        await this.auditEventRepo.record({
          action: NSAudit.EAction.ERP_MATERIAL_TXN_EXPORTED,
          subjectType: 'MATERIAL_TRANSACTION',
          subjectId: row.id!,
          metadata: {
            transactionType: row.transactionType,
            itemCode: row.itemCode,
            qty: Number(row.qty),
          },
        });
      }
    }

    return {
      count: items.length,
      nextSinceId: items.length > 0 ? items[items.length - 1].id : null,
      items,
    };
  }

  @DefTransaction()
  async acknowledge(
    dto: ErpAckMaterialTransactionsDto,
  ): Promise<ErpMaterialTransactionMutationResponseDto> {
    const ackAt = new Date();
    const results: ErpMaterialTransactionMutationResultDto[] = [];

    for (const item of dto.items) {
      const updated = await this.materialTransactionRepo.markAcknowledged({
        id: item.id,
        erpDocumentRef: item.erpDocumentRef ?? null,
        ackAt,
      });
      results.push({
        id: updated.id!,
        exportStatus: updated.exportStatus,
      });
      await this.auditEventRepo.record({
        action: NSAudit.EAction.ERP_MATERIAL_TXN_ACKNOWLEDGED,
        subjectType: 'MATERIAL_TRANSACTION',
        subjectId: updated.id!,
        metadata: {
          erpDocumentRef: updated.erpDocumentRef,
          erpAckAt: updated.erpAckAt,
        },
      });
    }

    return { count: results.length, items: results };
  }

  @DefTransaction()
  async fail(
    dto: ErpFailMaterialTransactionsDto,
  ): Promise<ErpMaterialTransactionMutationResponseDto> {
    const results: ErpMaterialTransactionMutationResultDto[] = [];

    for (const item of dto.items) {
      const updated = await this.materialTransactionRepo.markFailed({
        id: item.id,
        error: item.error.trim(),
      });
      results.push({
        id: updated.id!,
        exportStatus: updated.exportStatus,
      });
      await this.auditEventRepo.record({
        action: NSAudit.EAction.ERP_MATERIAL_TXN_FAILED,
        subjectType: 'MATERIAL_TRANSACTION',
        subjectId: updated.id!,
        metadata: {
          exportError: updated.exportError,
        },
      });
    }

    return { count: results.length, items: results };
  }

  @DefTransaction()
  async reconcile(
    dto: ErpReconcileMaterialTransactionsDto,
  ): Promise<ErpMaterialTransactionMutationResponseDto> {
    const reconciledAt = new Date();
    const results: ErpMaterialTransactionMutationResultDto[] = [];

    for (const item of dto.items) {
      const updated = await this.materialTransactionRepo.markReconciled({
        id: item.id,
        note: item.note ?? null,
        reconciledAt,
      });
      results.push({
        id: updated.id!,
        exportStatus: updated.exportStatus,
      });
      await this.auditEventRepo.record({
        action: NSAudit.EAction.ERP_MATERIAL_TXN_RECONCILED,
        subjectType: 'MATERIAL_TRANSACTION',
        subjectId: updated.id!,
        metadata: {
          erpReconciledAt: updated.erpReconciledAt,
          erpReconcileNote: updated.erpReconcileNote,
        },
      });
    }

    return { count: results.length, items: results };
  }

  @DefTransaction()
  async retry(
    dto: ErpRetryMaterialTransactionsDto,
  ): Promise<ErpMaterialTransactionMutationResponseDto> {
    const results: ErpMaterialTransactionMutationResultDto[] = [];

    for (const id of dto.ids) {
      const updated = await this.materialTransactionRepo.retryFailed(id);
      results.push({
        id: updated.id!,
        exportStatus: updated.exportStatus,
      });
      await this.auditEventRepo.record({
        action: NSAudit.EAction.ERP_MATERIAL_TXN_RETRIED,
        subjectType: 'MATERIAL_TRANSACTION',
        subjectId: updated.id!,
        metadata: {
          exportStatus: updated.exportStatus,
        },
      });
    }

    return { count: results.length, items: results };
  }

  private buildPullQuery(
    exportStatuses: NSErp.EMaterialTransactionExportStatus[],
  ) {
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
        'txn.exportStatus AS "exportStatus"',
        'txn.exportedAt AS "exportedAt"',
        'txn.erpDocumentRef AS "erpDocumentRef"',
        'txn.erpAckAt AS "erpAckAt"',
        'txn.exportError AS "exportError"',
        'txn.erpReconciledAt AS "erpReconciledAt"',
      ]);

    if (exportStatuses.length > 0) {
      qb.andWhere('txn.exportStatus IN (:...exportStatuses)', {
        exportStatuses,
      });
    }

    return qb;
  }

  private toItemDto(row: RawTxnRow): ErpMaterialTransactionItemDto {
    return {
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
      exportStatus: row.exportStatus,
      exportedAt: row.exportedAt ? toIso(row.exportedAt) : null,
      erpDocumentRef: row.erpDocumentRef ?? null,
      erpAckAt: row.erpAckAt ? toIso(row.erpAckAt) : null,
      exportError: row.exportError ?? null,
      erpReconciledAt: row.erpReconciledAt
        ? toIso(row.erpReconciledAt)
        : null,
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
  exportStatus: NSErp.EMaterialTransactionExportStatus;
  exportedAt: Date | string | null;
  erpDocumentRef: string | null;
  erpAckAt: Date | string | null;
  exportError: string | null;
  erpReconciledAt: Date | string | null;
}

function toIso(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}
