import { Injectable } from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { In, MoreThanOrEqual } from 'typeorm';
import {
  NSApproval,
  NSMaterial,
  NSOutbox,
  NSProduction,
  NSQuality,
} from '~/common/enums';
import {
  ApprovalRequestRepo,
  BatchRepo,
  FactoryRepo,
  InventoryLotRepo,
  MaterialRequestRepo,
  NonConformanceRepo,
  OutboxMessageRepo,
  ProductionLineRepo,
  ProductionOrderRepo,
  QualityHoldRepo,
  QualityInspectionRepo,
  ShiftCalendarRepo,
  SiteRepo,
  WorkCenterRepo,
} from '~/domains/primary';
import {
  ActiveBatchDto,
  ActiveQualityHoldDto,
  AlertsExceptionsSummaryDto,
  BatchSummaryDto,
  DashboardSummaryResponseDto,
  MaterialStatusSummaryDto,
  OutboxErrorItemDto,
  PendingApprovalItemDto,
  PlantCapacitySummaryDto,
  ProductionOrderSummaryDto,
  ProductionTodaySummaryDto,
  QualityStatusSummaryDto,
  RecentProductionOrderDto,
} from './dto/dashboard-summary.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepo(ProductionOrderRepo)
    private readonly productionOrderRepo: ProductionOrderRepo,
    @InjectRepo(BatchRepo)
    private readonly batchRepo: BatchRepo,
    @InjectRepo(MaterialRequestRepo)
    private readonly materialRequestRepo: MaterialRequestRepo,
    @InjectRepo(InventoryLotRepo)
    private readonly inventoryLotRepo: InventoryLotRepo,
    @InjectRepo(QualityInspectionRepo)
    private readonly qualityInspectionRepo: QualityInspectionRepo,
    @InjectRepo(QualityHoldRepo)
    private readonly qualityHoldRepo: QualityHoldRepo,
    @InjectRepo(NonConformanceRepo)
    private readonly nonConformanceRepo: NonConformanceRepo,
    @InjectRepo(ApprovalRequestRepo)
    private readonly approvalRequestRepo: ApprovalRequestRepo,
    @InjectRepo(OutboxMessageRepo)
    private readonly outboxMessageRepo: OutboxMessageRepo,
    @InjectRepo(SiteRepo)
    private readonly siteRepo: SiteRepo,
    @InjectRepo(FactoryRepo)
    private readonly factoryRepo: FactoryRepo,
    @InjectRepo(ProductionLineRepo)
    private readonly productionLineRepo: ProductionLineRepo,
    @InjectRepo(WorkCenterRepo)
    private readonly workCenterRepo: WorkCenterRepo,
    @InjectRepo(ShiftCalendarRepo)
    private readonly shiftCalendarRepo: ShiftCalendarRepo,
  ) {}

  async getSummary(): Promise<DashboardSummaryResponseDto> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString().slice(0, 10);

    const [
      poCounts,
      recentOrders,
      batchCounts,
      activeBatchesRaw,
      todayBatches,
      materialRequestCounts,
      inventoryLotCounts,
      inspectionCounts,
      inspectionResultCounts,
      activeQualityHoldsRaw,
      pendingNcCount,
      sitesCount,
      factoriesCount,
      linesCount,
      workCentersCount,
      todayShiftCalendars,
      pendingApprovalsRaw,
      outboxErrorsRaw,
    ] = await Promise.all([
      // 1. Production Orders status breakdown
      this.productionOrderRepo
        .createQueryBuilder('po')
        .select('po.status', 'status')
        .addSelect('COUNT(po.id)', 'count')
        .groupBy('po.status')
        .getRawMany<{ status: string; count: string }>(),

      // 2. Recent Production Orders (last 6)
      this.productionOrderRepo.find({
        order: { createdDate: 'DESC' },
        take: 6,
      }),

      // 3. Batches status breakdown
      this.batchRepo
        .createQueryBuilder('b')
        .select('b.status', 'status')
        .addSelect('COUNT(b.id)', 'count')
        .groupBy('b.status')
        .getRawMany<{ status: string; count: string }>(),

      // 4. Active Batches currently RUNNING, PAUSED, HOLD, DISPATCHED, READY
      this.batchRepo.find({
        where: {
          status: In([
            NSProduction.EBatchStatus.RUNNING,
            NSProduction.EBatchStatus.PAUSED,
            NSProduction.EBatchStatus.HOLD,
            NSProduction.EBatchStatus.DISPATCHED,
            NSProduction.EBatchStatus.READY,
          ]),
        },
        relations: ['productionOrder'],
        order: { updatedDate: 'DESC' },
        take: 10,
      }),

      // 5. Today's batches for output rollup
      this.batchRepo.find({
        where: {
          updatedDate: MoreThanOrEqual(today),
        },
      }),

      // 6. Material Requests status breakdown
      this.materialRequestRepo
        .createQueryBuilder('mr')
        .select('mr.status', 'status')
        .addSelect('COUNT(mr.id)', 'count')
        .groupBy('mr.status')
        .getRawMany<{ status: string; count: string }>(),

      // 7. Inventory Lots status breakdown
      this.inventoryLotRepo
        .createQueryBuilder('il')
        .select('il.status', 'status')
        .addSelect('COUNT(il.id)', 'count')
        .groupBy('il.status')
        .getRawMany<{ status: string; count: string }>(),

      // 8. Quality Inspections status breakdown
      this.qualityInspectionRepo
        .createQueryBuilder('qi')
        .select('qi.status', 'status')
        .addSelect('COUNT(qi.id)', 'count')
        .groupBy('qi.status')
        .getRawMany<{ status: string; count: string }>(),

      // 9. Quality Inspections result breakdown
      this.qualityInspectionRepo
        .createQueryBuilder('qi')
        .select('qi.result', 'result')
        .addSelect('COUNT(qi.id)', 'count')
        .where('qi.result IS NOT NULL')
        .groupBy('qi.result')
        .getRawMany<{ result: string; count: string }>(),

      // 10. Active Quality Holds
      this.qualityHoldRepo.find({
        where: { status: NSQuality.EHoldStatus.ACTIVE },
        relations: ['batch'],
        order: { createdDate: 'DESC' },
        take: 5,
      }),

      // 11. Pending Non-Conformances
      this.nonConformanceRepo.count({
        where: { dispositionStatus: NSQuality.EDispositionStatus.PENDING },
      }),

      // 12. Plant counts
      this.siteRepo.count(),
      this.factoryRepo.count(),
      this.productionLineRepo.count(),
      this.workCenterRepo.count(),

      // 13. Today shift calendar
      this.shiftCalendarRepo.find({
        where: { workingDate: todayIso },
      }),

      // 14. Pending Approvals
      this.approvalRequestRepo.find({
        where: { status: NSApproval.EStatus.PENDING },
        order: { requestedAt: 'DESC' },
        take: 5,
      }),

      // 15. Outbox Errors / Dead letters
      this.outboxMessageRepo.find({
        where: {
          status: In([
            NSOutbox.EStatus.FAILED,
            NSOutbox.EStatus.DEAD_LETTER,
            NSOutbox.EStatus.RETRY,
          ]),
        },
        order: { createdDate: 'DESC' },
        take: 5,
      }),
    ]);

    // Parse PO Counts
    const poStatusMap: Record<string, number> = {};
    let poTotal = 0;
    for (const item of poCounts) {
      const cnt = Number(item.count) || 0;
      poStatusMap[item.status] = cnt;
      poTotal += cnt;
    }

    const recentOrdersDto: RecentProductionOrderDto[] = recentOrders.map((o) => ({
      id: o.id!,
      orderNo: o.orderNo,
      itemCode: o.item?.code ?? null,
      recipeCode: o.recipeCode,
      status: o.status,
      plannedQty: Number(o.plannedQty),
      uom: o.uom,
      lineCode: o.lineCode ?? null,
      workCenterCode: o.workCenterCode ?? null,
      plannedStartAt: o.plannedStartAt ?? null,
      releasedAt: o.releasedAt ?? null,
    }));

    const productionOrders: ProductionOrderSummaryDto = {
      total: poTotal,
      draft: poStatusMap[NSProduction.EOrderStatus.DRAFT] ?? 0,
      released: poStatusMap[NSProduction.EOrderStatus.RELEASED] ?? 0,
      inProgress: poStatusMap[NSProduction.EOrderStatus.IN_PROGRESS] ?? 0,
      completed: poStatusMap[NSProduction.EOrderStatus.COMPLETED] ?? 0,
      cancelled: poStatusMap[NSProduction.EOrderStatus.CANCELLED] ?? 0,
      recentOrders: recentOrdersDto,
    };

    // Parse Batch Counts
    const batchStatusMap: Record<string, number> = {};
    let batchTotal = 0;
    for (const item of batchCounts) {
      const cnt = Number(item.count) || 0;
      batchStatusMap[item.status] = cnt;
      batchTotal += cnt;
    }

    const activeBatchesDto: ActiveBatchDto[] = activeBatchesRaw.map((b) => ({
      id: b.id!,
      batchNumber: b.batchNumber,
      productionOrderId: b.productionOrderId,
      orderNo: b.productionOrder?.orderNo ?? null,
      status: b.status,
      qcStatus: b.qcStatus,
      planQty: Number(b.planQty),
      actualQty: Number(b.actualQty),
      goodQty: Number(b.goodQty),
      rejectQty: Number(b.rejectQty),
      scrapQty: Number(b.scrapQty),
      uom: b.uom,
      updatedDate: b.updatedDate ?? null,
    }));

    const batches: BatchSummaryDto = {
      total: batchTotal,
      planned: batchStatusMap[NSProduction.EBatchStatus.PLANNED] ?? 0,
      ready: batchStatusMap[NSProduction.EBatchStatus.READY] ?? 0,
      dispatched: batchStatusMap[NSProduction.EBatchStatus.DISPATCHED] ?? 0,
      running: batchStatusMap[NSProduction.EBatchStatus.RUNNING] ?? 0,
      paused: batchStatusMap[NSProduction.EBatchStatus.PAUSED] ?? 0,
      hold: batchStatusMap[NSProduction.EBatchStatus.HOLD] ?? 0,
      completed: batchStatusMap[NSProduction.EBatchStatus.COMPLETED] ?? 0,
      closed: batchStatusMap[NSProduction.EBatchStatus.CLOSED] ?? 0,
      cancelled: batchStatusMap[NSProduction.EBatchStatus.CANCELLED] ?? 0,
      activeBatches: activeBatchesDto,
    };

    // Rollup Today Production
    let plannedOutput = 0;
    let actualOutput = 0;
    let goodOutput = 0;
    let rejectOutput = 0;
    let scrapOutput = 0;
    let completedBatchCountToday = 0;

    for (const b of todayBatches) {
      plannedOutput += Number(b.planQty) || 0;
      actualOutput += Number(b.actualQty) || 0;
      goodOutput += Number(b.goodQty) || 0;
      rejectOutput += Number(b.rejectQty) || 0;
      scrapOutput += Number(b.scrapQty) || 0;
      if (
        b.status === NSProduction.EBatchStatus.COMPLETED ||
        b.status === NSProduction.EBatchStatus.CLOSED
      ) {
        completedBatchCountToday += 1;
      }
    }

    const todayProduction: ProductionTodaySummaryDto = {
      plannedOutput,
      actualOutput,
      goodOutput,
      rejectOutput,
      scrapOutput,
      activeBatchCount:
        (batchStatusMap[NSProduction.EBatchStatus.RUNNING] ?? 0) +
        (batchStatusMap[NSProduction.EBatchStatus.PAUSED] ?? 0) +
        (batchStatusMap[NSProduction.EBatchStatus.HOLD] ?? 0),
      completedBatchCountToday,
    };

    // Material Summary
    const mrStatusMap: Record<string, number> = {};
    let mrTotal = 0;
    for (const item of materialRequestCounts) {
      const cnt = Number(item.count) || 0;
      mrStatusMap[item.status] = cnt;
      mrTotal += cnt;
    }

    const ilStatusMap: Record<string, number> = {};
    let ilTotal = 0;
    for (const item of inventoryLotCounts) {
      const cnt = Number(item.count) || 0;
      ilStatusMap[item.status] = cnt;
      ilTotal += cnt;
    }

    const materials: MaterialStatusSummaryDto = {
      requestSummary: {
        total: mrTotal,
        draft: mrStatusMap[NSMaterial.EMaterialRequestStatus.DRAFT] ?? 0,
        submitted:
          mrStatusMap[NSMaterial.EMaterialRequestStatus.SUBMITTED] ?? 0,
        approved: mrStatusMap[NSMaterial.EMaterialRequestStatus.APPROVED] ?? 0,
        closed: mrStatusMap[NSMaterial.EMaterialRequestStatus.CLOSED] ?? 0,
        cancelled:
          mrStatusMap[NSMaterial.EMaterialRequestStatus.CANCELLED] ?? 0,
      },
      inventoryLotSummary: {
        total: ilTotal,
        available: ilStatusMap[NSMaterial.EInventoryLotStatus.AVAILABLE] ?? 0,
        hold: ilStatusMap[NSMaterial.EInventoryLotStatus.HOLD] ?? 0,
        expired: ilStatusMap[NSMaterial.EInventoryLotStatus.EXPIRED] ?? 0,
        blocked: ilStatusMap[NSMaterial.EInventoryLotStatus.BLOCKED] ?? 0,
      },
    };

    // Quality Summary
    const qiStatusMap: Record<string, number> = {};
    let qiTotal = 0;
    for (const item of inspectionCounts) {
      const cnt = Number(item.count) || 0;
      qiStatusMap[item.status] = cnt;
      qiTotal += cnt;
    }

    const qiResultMap: Record<string, number> = {};
    for (const item of inspectionResultCounts) {
      qiResultMap[item.result] = Number(item.count) || 0;
    }

    const activeHoldsDto: ActiveQualityHoldDto[] = activeQualityHoldsRaw.map(
      (h) => ({
        id: h.id!,
        batchId: h.batchId,
        batchNumber: h.batch?.batchNumber ?? null,
        reason: h.reason,
        status: h.status,
        createdDate: h.createdDate!,
      }),
    );

    const quality: QualityStatusSummaryDto = {
      inspectionSummary: {
        total: qiTotal,
        draft: qiStatusMap[NSQuality.EInspectionStatus.DRAFT] ?? 0,
        inProgress:
          qiStatusMap[NSQuality.EInspectionStatus.IN_PROGRESS] ?? 0,
        completed:
          qiStatusMap[NSQuality.EInspectionStatus.COMPLETED] ?? 0,
        passed: qiResultMap[NSQuality.EInspectionResult.PASS] ?? 0,
        failed: qiResultMap[NSQuality.EInspectionResult.FAIL] ?? 0,
        conditional:
          qiResultMap[NSQuality.EInspectionResult.CONDITIONAL] ?? 0,
      },
      activeHoldCount: activeQualityHoldsRaw.length,
      pendingNcCount,
      activeHolds: activeHoldsDto,
    };

    // Plant Capacity
    let todayCapacityMinutes = 0;
    for (const sc of todayShiftCalendars) {
      todayCapacityMinutes += Number(sc.capacityMinutes) || 0;
    }

    const plantCapacity: PlantCapacitySummaryDto = {
      siteCount: sitesCount,
      factoryCount: factoriesCount,
      lineCount: linesCount,
      workCenterCount: workCentersCount,
      todayCapacityMinutes,
    };

    // Alerts & Exceptions
    const pendingApprovalsDto: PendingApprovalItemDto[] =
      pendingApprovalsRaw.map((a) => ({
        id: a.id!,
        requestNo: a.requestNo,
        approvalType: a.approvalType,
        subjectType: a.subjectType,
        requestedBy: a.requestedBy,
        requestedAt: a.requestedAt,
      }));

    const outboxErrorsDto: OutboxErrorItemDto[] = outboxErrorsRaw.map((o) => ({
      id: o.id!,
      eventType: o.eventType,
      aggregateType: o.aggregateType,
      attempts: o.attempts,
      lastError: o.lastError ?? null,
      status: o.status,
      createdDate: o.createdDate!,
    }));

    const alerts: AlertsExceptionsSummaryDto = {
      pendingApprovalsCount: pendingApprovalsRaw.length,
      activeQualityHoldsCount: activeQualityHoldsRaw.length,
      outboxErrorsCount: outboxErrorsRaw.length,
      pendingApprovals: pendingApprovalsDto,
      outboxErrors: outboxErrorsDto,
    };

    return {
      productionOrders,
      batches,
      todayProduction,
      materials,
      quality,
      plantCapacity,
      alerts,
      serverTime: new Date().toISOString(),
    };
  }
}
