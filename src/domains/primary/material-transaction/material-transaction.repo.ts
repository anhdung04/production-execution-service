import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSErp } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { MaterialTransactionEntity } from './material-transaction.entity';

@DefEntityRepository(MaterialTransactionEntity)
export class MaterialTransactionRepo extends PrimaryRepo<MaterialTransactionEntity> {
  findForUpdateById(id: string): Promise<MaterialTransactionEntity | null> {
    return this.createQueryBuilder('txn')
      .setLock('pessimistic_write')
      .where('txn.id = :id', { id })
      .getOne();
  }

  findForUpdateByIds(ids: string[]): Promise<MaterialTransactionEntity[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    return this.createQueryBuilder('txn')
      .setLock('pessimistic_write')
      .where('txn.id IN (:...ids)', { ids })
      .orderBy('txn.id', 'ASC')
      .getMany();
  }

  async claimForExport(ids: string[]): Promise<MaterialTransactionEntity[]> {
    if (ids.length === 0) {
      return [];
    }

    const now = new Date();
    const result = await this.createQueryBuilder()
      .update(MaterialTransactionEntity)
      .set({
        exportStatus: NSErp.EMaterialTransactionExportStatus.EXPORTED,
        exportedAt: now,
        exportError: null,
      })
      .where('id IN (:...ids)', { ids })
      .andWhere('exportStatus IN (:...statuses)', {
        statuses: [
          NSErp.EMaterialTransactionExportStatus.PENDING,
          NSErp.EMaterialTransactionExportStatus.FAILED,
        ],
      })
      .returning('*')
      .execute();

    return result.raw as MaterialTransactionEntity[];
  }

  async markAcknowledged(params: {
    id: string;
    erpDocumentRef?: string | null;
    ackAt: Date;
  }): Promise<MaterialTransactionEntity> {
    const result = await this.createQueryBuilder()
      .update(MaterialTransactionEntity)
      .set({
        exportStatus: NSErp.EMaterialTransactionExportStatus.ACKNOWLEDGED,
        erpDocumentRef: params.erpDocumentRef ?? null,
        erpAckAt: params.ackAt,
        exportError: null,
      })
      .where('id = :id', { id: params.id })
      .andWhere('exportStatus = :status', {
        status: NSErp.EMaterialTransactionExportStatus.EXPORTED,
      })
      .returning('*')
      .execute();

    const updated = (result.raw as MaterialTransactionEntity[])[0];
    if (!updated) {
      throw new BusinessException(
        `Transaction "${params.id}" is not in EXPORTED status`,
      );
    }
    return updated;
  }

  async markFailed(params: {
    id: string;
    error: string;
  }): Promise<MaterialTransactionEntity> {
    const result = await this.createQueryBuilder()
      .update(MaterialTransactionEntity)
      .set({
        exportStatus: NSErp.EMaterialTransactionExportStatus.FAILED,
        exportError: params.error,
      })
      .where('id = :id', { id: params.id })
      .andWhere('exportStatus = :status', {
        status: NSErp.EMaterialTransactionExportStatus.EXPORTED,
      })
      .returning('*')
      .execute();

    const updated = (result.raw as MaterialTransactionEntity[])[0];
    if (!updated) {
      throw new BusinessException(
        `Transaction "${params.id}" is not in EXPORTED status`,
      );
    }
    return updated;
  }

  async markReconciled(params: {
    id: string;
    note?: string | null;
    reconciledAt: Date;
  }): Promise<MaterialTransactionEntity> {
    const result = await this.createQueryBuilder()
      .update(MaterialTransactionEntity)
      .set({
        exportStatus: NSErp.EMaterialTransactionExportStatus.RECONCILED,
        erpReconciledAt: params.reconciledAt,
        erpReconcileNote: params.note?.trim() || null,
      })
      .where('id = :id', { id: params.id })
      .andWhere('exportStatus = :status', {
        status: NSErp.EMaterialTransactionExportStatus.ACKNOWLEDGED,
      })
      .returning('*')
      .execute();

    const updated = (result.raw as MaterialTransactionEntity[])[0];
    if (!updated) {
      throw new BusinessException(
        `Transaction "${params.id}" is not in ACKNOWLEDGED status`,
      );
    }
    return updated;
  }

  async retryFailed(id: string): Promise<MaterialTransactionEntity> {
    const result = await this.createQueryBuilder()
      .update(MaterialTransactionEntity)
      .set({
        exportStatus: NSErp.EMaterialTransactionExportStatus.PENDING,
        exportError: null,
        exportedAt: null,
        erpDocumentRef: null,
        erpAckAt: null,
      })
      .where('id = :id', { id })
      .andWhere('exportStatus = :status', {
        status: NSErp.EMaterialTransactionExportStatus.FAILED,
      })
      .returning('*')
      .execute();

    const updated = (result.raw as MaterialTransactionEntity[])[0];
    if (!updated) {
      throw new BusinessException(
        `Transaction "${id}" is not in FAILED status`,
      );
    }
    return updated;
  }
}
