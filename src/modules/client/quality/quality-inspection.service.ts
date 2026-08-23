import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { nanoid } from 'nanoid';
import { BusinessException } from '~/@systems/exceptions';
import { NSApproval, NSAudit, NSMaterial, NSQuality } from '~/common/enums';
import {
  AuditEventRepo,
  BatchRepo,
  FinishedGoodLotEntity,
  FinishedGoodLotRepo,
  InventoryLotRepo,
  NonConformanceEntity,
  NonConformanceRepo,
  OrderMaterialRepo,
  QualityHoldEntity,
  QualityHoldRepo,
  QualityInspectionEntity,
  QualityInspectionRepo,
  QualityInspectionResultRepo,
  QualityPlanCharacteristicRepo,
  QualityPlanRepo,
} from '~/domains/primary';
import {
  assertBatchCanStartInspection,
  assertCanCompleteInspection,
  assertCanDisposition,
  assertCanReleaseFinishedGood,
  batchQcAfterDisposition,
  deriveInspectionResult,
  evaluateCharacteristic,
  mapInspectionResultToBatchQc,
} from './domain/quality-lifecycle';
import {
  CompleteQualityInspectionDto,
  CreateNonConformanceDto,
  DispositionNonConformanceDto,
  RecordInspectionResultDto,
  ReleaseFinishedGoodDto,
  ReleaseQualityHoldDto,
  StartQualityInspectionDto,
} from './dto/quality.dto';
import { ApprovalRequestService } from '../approval/approval-request.service';

@Injectable()
export class QualityInspectionService {
  constructor(
    @InjectRepo(BatchRepo)
    private readonly batchRepo: BatchRepo,
    @InjectRepo(QualityPlanRepo)
    private readonly qualityPlanRepo: QualityPlanRepo,
    @InjectRepo(QualityPlanCharacteristicRepo)
    private readonly qualityPlanCharacteristicRepo: QualityPlanCharacteristicRepo,
    @InjectRepo(QualityInspectionRepo)
    private readonly qualityInspectionRepo: QualityInspectionRepo,
    @InjectRepo(QualityInspectionResultRepo)
    private readonly qualityInspectionResultRepo: QualityInspectionResultRepo,
    @InjectRepo(QualityHoldRepo)
    private readonly qualityHoldRepo: QualityHoldRepo,
    @InjectRepo(NonConformanceRepo)
    private readonly nonConformanceRepo: NonConformanceRepo,
    @InjectRepo(FinishedGoodLotRepo)
    private readonly finishedGoodLotRepo: FinishedGoodLotRepo,
    @InjectRepo(InventoryLotRepo)
    private readonly inventoryLotRepo: InventoryLotRepo,
    @InjectRepo(OrderMaterialRepo)
    private readonly orderMaterialRepo: OrderMaterialRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
    private readonly approvalRequestService: ApprovalRequestService,
  ) {}

  listByBatch(batchId: string): Promise<QualityInspectionEntity[]> {
    return this.qualityInspectionRepo.findByBatchId(batchId);
  }

  async getInspection(id: string): Promise<QualityInspectionEntity> {
    const inspection = await this.qualityInspectionRepo.findOne({
      where: { id },
      relations: ['results'],
    });
    if (!inspection) {
      throw new BusinessException(`Quality inspection "${id}" not found`);
    }
    return inspection;
  }

  @DefTransaction()
  async startInspection(
    batchId: string,
    dto: StartQualityInspectionDto = {},
  ): Promise<QualityInspectionEntity> {
    const batch = await this.batchRepo.findForUpdateById(batchId);
    if (!batch) {
      throw new BusinessException(`Batch "${batchId}" not found`);
    }

    assertBatchCanStartInspection({
      batchStatus: batch.status,
      qcStatus: batch.qcStatus,
    });

    const open = await this.qualityInspectionRepo.findOpenByBatchId(batchId);
    if (open) {
      throw new BusinessException(
        `Batch already has an open inspection "${open.inspectionNo}"`,
      );
    }

    let qualityPlanId = dto.qualityPlanId ?? null;
    if (!qualityPlanId) {
      const product = await this.orderMaterialRepo.findProductLineByOrder(
        batch.productionOrderId,
      );
      if (product) {
        const activePlan = await this.qualityPlanRepo.findActiveByItemId(
          product.itemId,
        );
        qualityPlanId = activePlan?.id ?? null;
      }
    } else {
      const plan = await this.qualityPlanRepo.findOne({
        where: { id: qualityPlanId },
      });
      if (!plan) {
        throw new BusinessException(`Quality plan "${qualityPlanId}" not found`);
      }
    }

    const inspection = await this.qualityInspectionRepo.save({
      inspectionNo: this.generateInspectionNo(),
      batchId,
      qualityPlanId,
      status: NSQuality.EInspectionStatus.IN_PROGRESS,
      note: dto.note?.trim() || null,
      startedAt: new Date(),
    });

    await this.auditEventRepo.record({
      action: NSAudit.EAction.QUALITY_INSPECTION_STARTED,
      subjectType: 'QUALITY_INSPECTION',
      subjectId: inspection.id!,
      metadata: {
        batchId,
        batchNumber: batch.batchNumber,
        qualityPlanId,
        inspectionNo: inspection.inspectionNo,
      },
    });

    return this.getInspection(inspection.id!);
  }

  @DefTransaction()
  async recordResults(
    inspectionId: string,
    results: RecordInspectionResultDto[],
  ): Promise<QualityInspectionEntity> {
    const inspection = await this.qualityInspectionRepo.findForUpdateById(
      inspectionId,
    );
    if (!inspection) {
      throw new BusinessException(`Quality inspection "${inspectionId}" not found`);
    }
    if (inspection.status !== NSQuality.EInspectionStatus.IN_PROGRESS) {
      throw new BusinessException(
        `Results can only be recorded while inspection is IN_PROGRESS (got "${inspection.status}")`,
      );
    }

    const planCharacteristics = inspection.qualityPlanId
      ? await this.qualityPlanCharacteristicRepo.findByPlanId(
          inspection.qualityPlanId,
        )
      : [];
    const requiredByCode = new Map(
      planCharacteristics.map((characteristic) => [
        characteristic.characteristicCode,
        characteristic.isRequired,
      ]),
    );

    for (const result of results) {
      const code = result.characteristicCode.trim().toUpperCase();
      const passFail = evaluateCharacteristic({
        measuredValue: result.measuredValue,
        specMin: result.specMin,
        specMax: result.specMax,
      });

      const existing = await this.qualityInspectionResultRepo.findOne({
        where: { inspectionId, characteristicCode: code },
      });
      if (existing) {
        existing.name = result.name.trim();
        existing.specMin = result.specMin ?? null;
        existing.specMax = result.specMax ?? null;
        existing.measuredValue = result.measuredValue;
        existing.uom = result.uom?.trim() || null;
        existing.passFail = passFail;
        existing.note = result.note?.trim() || null;
        await this.qualityInspectionResultRepo.save(existing);
      } else {
        await this.qualityInspectionResultRepo.save({
          inspectionId,
          characteristicCode: code,
          name: result.name.trim(),
          specMin: result.specMin ?? null,
          specMax: result.specMax ?? null,
          measuredValue: result.measuredValue,
          uom: result.uom?.trim() || null,
          passFail,
          note: result.note?.trim() || null,
        });
      }

      if (!requiredByCode.has(code)) {
        requiredByCode.set(code, true);
      }
    }

    return this.getInspection(inspectionId);
  }

  @DefTransaction()
  async completeInspection(
    inspectionId: string,
    dto: CompleteQualityInspectionDto = {},
  ): Promise<QualityInspectionEntity> {
    if (dto.results?.length) {
      await this.recordResults(inspectionId, dto.results);
    }

    const inspection = await this.qualityInspectionRepo.findForUpdateById(
      inspectionId,
    );
    if (!inspection) {
      throw new BusinessException(`Quality inspection "${inspectionId}" not found`);
    }
    assertCanCompleteInspection(inspection.status);

    const savedResults = await this.qualityInspectionResultRepo.find({
      where: { inspectionId },
    });
    if (savedResults.length === 0) {
      throw new BusinessException('Inspection requires at least one result');
    }

    const planCharacteristics = inspection.qualityPlanId
      ? await this.qualityPlanCharacteristicRepo.findByPlanId(
          inspection.qualityPlanId,
        )
      : [];
    const requiredByCode = new Map(
      planCharacteristics.map((characteristic) => [
        characteristic.characteristicCode,
        characteristic.isRequired,
      ]),
    );

    for (const required of planCharacteristics.filter((c) => c.isRequired)) {
      const recorded = savedResults.find(
        (result) => result.characteristicCode === required.characteristicCode,
      );
      if (!recorded) {
        throw new BusinessException(
          `Missing required characteristic "${required.characteristicCode}"`,
        );
      }
    }

    const overall = deriveInspectionResult(
      savedResults.map((result) => ({
        passFail: result.passFail,
        isRequired: requiredByCode.get(result.characteristicCode) ?? true,
      })),
    );

    inspection.status = NSQuality.EInspectionStatus.COMPLETED;
    inspection.result = overall;
    inspection.note = dto.note?.trim() || inspection.note || null;
    inspection.completedAt = new Date();
    await this.qualityInspectionRepo.save(inspection);

    const batch = await this.batchRepo.findForUpdateById(inspection.batchId);
    if (!batch) {
      throw new BusinessException(`Batch "${inspection.batchId}" not found`);
    }

    const nextQcStatus = mapInspectionResultToBatchQc(overall);
    batch.qcStatus = nextQcStatus;
    await this.batchRepo.save(batch);

    const finishedGoodLot = await this.finishedGoodLotRepo.findByBatchId(
      batch.id!,
    );

    if (overall === NSQuality.EInspectionResult.FAIL) {
      await this.placeHold({
        batchId: batch.id!,
        finishedGoodLotId: finishedGoodLot?.id ?? null,
        inspectionId: inspection.id!,
        reason: dto.note?.trim() || 'Inspection failed',
      });
      if (finishedGoodLot) {
        finishedGoodLot.qcStatus = NSQuality.EQcStatus.QC_FAILED;
        await this.finishedGoodLotRepo.save(finishedGoodLot);
        await this.setInventoryHold(finishedGoodLot);
      }
    } else if (finishedGoodLot) {
      finishedGoodLot.qcStatus = NSQuality.EQcStatus.QC_PASSED;
      await this.finishedGoodLotRepo.save(finishedGoodLot);
    }

    await this.auditEventRepo.record({
      action: NSAudit.EAction.QUALITY_INSPECTION_COMPLETED,
      subjectType: 'QUALITY_INSPECTION',
      subjectId: inspection.id!,
      metadata: {
        batchId: batch.id!,
        batchNumber: batch.batchNumber,
        result: overall,
        qcStatus: batch.qcStatus,
      },
    });

    return this.getInspection(inspection.id!);
  }

  @DefTransaction()
  async releaseFinishedGood(
    batchId: string,
    dto: ReleaseFinishedGoodDto = {},
  ): Promise<FinishedGoodLotEntity> {
    const batch = await this.batchRepo.findForUpdateById(batchId);
    if (!batch) {
      throw new BusinessException(`Batch "${batchId}" not found`);
    }
    assertCanReleaseFinishedGood(batch.qcStatus);

    const pendingNc = await this.nonConformanceRepo.findPendingByBatchId(batchId);
    if (pendingNc.length > 0) {
      throw new BusinessException(
        'Cannot release finished good while non-conformances are pending disposition',
      );
    }

    const activeHold = await this.qualityHoldRepo.findActiveByBatchId(batchId);
    if (activeHold) {
      throw new BusinessException(
        'Cannot release finished good while an active quality hold exists',
      );
    }

    const finishedGoodLot = await this.finishedGoodLotRepo.findByBatchId(batchId);
    if (!finishedGoodLot) {
      throw new BusinessException(
        `Finished good lot not found for batch "${batchId}"`,
      );
    }

    batch.qcStatus = NSQuality.EQcStatus.RELEASED;
    await this.batchRepo.save(batch);

    finishedGoodLot.qcStatus = NSQuality.EQcStatus.RELEASED;
    const savedLot = await this.finishedGoodLotRepo.save(finishedGoodLot);
    await this.setInventoryAvailable(savedLot);

    await this.auditEventRepo.record({
      action: NSAudit.EAction.FINISHED_GOOD_RELEASED,
      subjectType: 'FINISHED_GOOD_LOT',
      subjectId: savedLot.id!,
      metadata: {
        batchId,
        lotNumber: savedLot.lotNumber,
        note: dto.note?.trim() || null,
      },
    });

    return savedLot;
  }

  @DefTransaction()
  async createNonConformance(
    dto: CreateNonConformanceDto,
  ): Promise<NonConformanceEntity> {
    const batch = await this.batchRepo.findOne({ where: { id: dto.batchId } });
    if (!batch) {
      throw new BusinessException(`Batch "${dto.batchId}" not found`);
    }

    const nc = await this.nonConformanceRepo.save({
      ncNo: this.generateNcNo(),
      batchId: dto.batchId,
      inspectionId: dto.inspectionId ?? null,
      qty: dto.qty,
      uom: dto.uom.trim(),
      reason: dto.reason.trim(),
      disposition: NSQuality.EDisposition.PENDING,
      dispositionStatus: NSQuality.EDispositionStatus.PENDING,
    });

    await this.auditEventRepo.record({
      action: NSAudit.EAction.NON_CONFORMANCE_CREATED,
      subjectType: 'NON_CONFORMANCE',
      subjectId: nc.id!,
      metadata: {
        batchId: dto.batchId,
        ncNo: nc.ncNo,
        qty: dto.qty,
        uom: dto.uom,
      },
    });

    return nc;
  }

  @DefTransaction()
  async requestDeviationApproval(id: string, note?: string) {
    const nc = await this.nonConformanceRepo.findOne({ where: { id } });
    if (!nc) {
      throw new BusinessException(`Non-conformance "${id}" not found`);
    }
    return this.approvalRequestService.create({
      approvalType: NSApproval.EType.NC_DISPOSITION,
      subjectType: 'NON_CONFORMANCE',
      subjectId: nc.id!,
      payload: {
        ncNo: nc.ncNo,
        batchId: nc.batchId,
        qty: Number(nc.qty),
        uom: nc.uom,
        note: note?.trim() || null,
      },
    });
  }

  @DefTransaction()
  async dispositionNonConformance(
    id: string,
    dto: DispositionNonConformanceDto,
  ): Promise<NonConformanceEntity> {
    const nc = await this.nonConformanceRepo.findForUpdateById(id);
    if (!nc) {
      throw new BusinessException(`Non-conformance "${id}" not found`);
    }

    assertCanDisposition({
      disposition: dto.disposition,
      dispositionStatus: nc.dispositionStatus,
      note: dto.note,
    });

    if (dto.disposition === NSQuality.EDisposition.DEVIATION) {
      const approved = await this.approvalRequestService.findApprovedBySubject({
        approvalType: NSApproval.EType.NC_DISPOSITION,
        subjectType: 'NON_CONFORMANCE',
        subjectId: nc.id!,
      });
      if (!approved) {
        throw new BusinessException(
          'DEVIATION disposition requires an approved NC_DISPOSITION request',
        );
      }
    }

    nc.disposition = dto.disposition;
    nc.dispositionStatus = NSQuality.EDispositionStatus.APPROVED;
    nc.dispositionNote = dto.note?.trim() || null;
    nc.dispositionAt = new Date();
    const saved = await this.nonConformanceRepo.save(nc);

    const batch = await this.batchRepo.findForUpdateById(nc.batchId);
    if (!batch) {
      throw new BusinessException(`Batch "${nc.batchId}" not found`);
    }

    batch.qcStatus = batchQcAfterDisposition(dto.disposition);
    if (dto.disposition === NSQuality.EDisposition.SCRAP) {
      batch.scrapQty = Number(batch.scrapQty) + Number(nc.qty);
    }
    await this.batchRepo.save(batch);

    const finishedGoodLot = await this.finishedGoodLotRepo.findByBatchId(
      batch.id!,
    );
    if (finishedGoodLot) {
      finishedGoodLot.qcStatus = batch.qcStatus;
      await this.finishedGoodLotRepo.save(finishedGoodLot);
      if (batch.qcStatus === NSQuality.EQcStatus.QC_PASSED) {
        await this.setInventoryAvailable(finishedGoodLot);
      } else if (batch.qcStatus === NSQuality.EQcStatus.QC_PENDING) {
        await this.setInventoryHold(finishedGoodLot);
      }
    }

    if (
      dto.disposition === NSQuality.EDisposition.DEVIATION ||
      dto.disposition === NSQuality.EDisposition.REWORK
    ) {
      const activeHold = await this.qualityHoldRepo.findActiveByBatchId(
        batch.id!,
      );
      if (activeHold) {
        activeHold.status = NSQuality.EHoldStatus.RELEASED;
        activeHold.releasedAt = new Date();
        activeHold.releaseNote =
          dto.note?.trim() || `Released via ${dto.disposition} disposition`;
        await this.qualityHoldRepo.save(activeHold);
      }
    }

    await this.auditEventRepo.record({
      action: NSAudit.EAction.NON_CONFORMANCE_DISPOSITIONED,
      subjectType: 'NON_CONFORMANCE',
      subjectId: saved.id!,
      metadata: {
        batchId: batch.id!,
        disposition: dto.disposition,
        batchQcStatus: batch.qcStatus,
      },
    });

    return saved;
  }

  @DefTransaction()
  async releaseHold(
    holdId: string,
    dto: ReleaseQualityHoldDto = {},
  ): Promise<QualityHoldEntity> {
    const hold = await this.qualityHoldRepo.findForUpdateById(holdId);
    if (!hold) {
      throw new BusinessException(`Quality hold "${holdId}" not found`);
    }
    if (hold.status !== NSQuality.EHoldStatus.ACTIVE) {
      throw new BusinessException('Quality hold is not active');
    }

    const batch = await this.batchRepo.findForUpdateById(hold.batchId);
    if (!batch) {
      throw new BusinessException(`Batch "${hold.batchId}" not found`);
    }
    if (batch.qcStatus !== NSQuality.EQcStatus.QC_PASSED) {
      throw new BusinessException(
        'Quality hold can only be released after batch QC is passed',
      );
    }

    hold.status = NSQuality.EHoldStatus.RELEASED;
    hold.releasedAt = new Date();
    hold.releaseNote = dto.note?.trim() || null;
    const saved = await this.qualityHoldRepo.save(hold);

    await this.auditEventRepo.record({
      action: NSAudit.EAction.QUALITY_HOLD_RELEASED,
      subjectType: 'QUALITY_HOLD',
      subjectId: saved.id!,
      metadata: {
        batchId: hold.batchId,
        note: saved.releaseNote,
      },
    });

    return saved;
  }

  private async placeHold(params: {
    batchId: string;
    finishedGoodLotId?: string | null;
    inspectionId?: string | null;
    reason: string;
  }): Promise<QualityHoldEntity> {
    const existing = await this.qualityHoldRepo.findActiveByBatchId(
      params.batchId,
    );
    if (existing) {
      return existing;
    }

    const hold = await this.qualityHoldRepo.save({
      batchId: params.batchId,
      finishedGoodLotId: params.finishedGoodLotId ?? null,
      inspectionId: params.inspectionId ?? null,
      status: NSQuality.EHoldStatus.ACTIVE,
      reason: params.reason,
    });

    await this.auditEventRepo.record({
      action: NSAudit.EAction.QUALITY_HOLD_PLACED,
      subjectType: 'QUALITY_HOLD',
      subjectId: hold.id!,
      metadata: {
        batchId: params.batchId,
        inspectionId: params.inspectionId ?? null,
        reason: params.reason,
      },
    });

    return hold;
  }

  private async setInventoryHold(lot: FinishedGoodLotEntity): Promise<void> {
    const inventory = await this.inventoryLotRepo.findByItemAndLotNumber(
      lot.itemId,
      lot.lotNumber,
    );
    if (inventory) {
      inventory.status = NSMaterial.EInventoryLotStatus.HOLD;
      await this.inventoryLotRepo.save(inventory);
    }
  }

  private async setInventoryAvailable(
    lot: FinishedGoodLotEntity,
  ): Promise<void> {
    const inventory = await this.inventoryLotRepo.findByItemAndLotNumber(
      lot.itemId,
      lot.lotNumber,
    );
    if (inventory) {
      inventory.status = NSMaterial.EInventoryLotStatus.AVAILABLE;
      await this.inventoryLotRepo.save(inventory);
    }
  }

  private generateInspectionNo(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `QI-${date}-${nanoid(8).toUpperCase()}`;
  }

  private generateNcNo(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `NC-${date}-${nanoid(8).toUpperCase()}`;
  }
}
