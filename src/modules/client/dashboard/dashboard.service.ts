import { Injectable } from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { In } from 'typeorm';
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
import { NSApproval, NSMaterial, NSOutbox, NSProduction, NSQuality } from '~/common/enums';
import { DashboardSummaryResponseDto } from './dto/dashboard-summary.dto';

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
    @InjectRepo(ApprovalRequestRepo)
    private readonly approvalRequestRepo: ApprovalRequestRepo,
    @InjectRepo(OutboxMessageRepo)
    private readonly outboxMessageRepo: OutboxMessageRepo,
  ) {}

  async getSummary(): Promise<DashboardSummaryResponseDto> {
    const orders = await this.productionOrderRepo.find({
      order: { createdDate: 'DESC' },
      take: 20,
    });

    const allOrders = await this.productionOrderRepo.find();
    const poDraft = allOrders.filter((o) => o.status === NSProduction.EOrderStatus.DRAFT).length;
    const poReleased = allOrders.filter((o) => o.status === NSProduction.EOrderStatus.RELEASED).length;
    const poInProgress = allOrders.filter((o) => o.status === NSProduction.EOrderStatus.IN_PROGRESS).length;
    const poCompleted = allOrders.filter((o) => o.status === NSProduction.EOrderStatus.COMPLETED).length;
    const poCancelled = allOrders.filter((o) => o.status === NSProduction.EOrderStatus.CANCELLED).length;

    const allBatches = await this.batchRepo.find({
      order: { updatedDate: 'DESC' },
    });

    const activeBatches = allBatches
      .filter((b) =>
        [
          NSProduction.EBatchStatus.READY,
          NSProduction.EBatchStatus.DISPATCHED,
          NSProduction.EBatchStatus.RUNNING,
          NSProduction.EBatchStatus.PAUSED,
          NSProduction.EBatchStatus.HOLD,
        ].includes(b.status as NSProduction.EBatchStatus),
      )
      .slice(0, 15)
      .map((b) => ({
        id: b.id!,
        batchNumber: b.batchNumber,
        productionOrderId: b.productionOrderId,
        orderNo: null,
        status: b.status,
        qcStatus: b.qcStatus,
        planQty: Number(b.planQty),
        actualQty: Number(b.actualQty),
        goodQty: Number(b.goodQty),
        rejectQty: Number(b.rejectQty),
        scrapQty: Number(b.scrapQty),
        uom: b.uom,
        updatedDate: b.updatedDate ? b.updatedDate.toISOString() : null,
      }));

    const batchSummary = {
      total: allBatches.length,
      planned: allBatches.filter((b) => b.status === NSProduction.EBatchStatus.PLANNED).length,
      ready: allBatches.filter((b) => b.status === NSProduction.EBatchStatus.READY).length,
      dispatched: allBatches.filter((b) => b.status === NSProduction.EBatchStatus.DISPATCHED).length,
      running: allBatches.filter((b) => b.status === NSProduction.EBatchStatus.RUNNING).length,
      paused: allBatches.filter((b) => b.status === NSProduction.EBatchStatus.PAUSED).length,
      hold: allBatches.filter((b) => b.status === NSProduction.EBatchStatus.HOLD).length,
      completed: allBatches.filter((b) => b.status === NSProduction.EBatchStatus.COMPLETED).length,
      closed: allBatches.filter((b) => b.status === NSProduction.EBatchStatus.CLOSED).length,
      cancelled: allBatches.filter((b) => b.status === NSProduction.EBatchStatus.CANCELLED).length,
      activeBatches,
    };

    const plannedOutput = allBatches.reduce((acc, b) => acc + Number(b.planQty || 0), 0);
    const actualOutput = allBatches.reduce((acc, b) => acc + Number(b.actualQty || 0), 0);
    const goodOutput = allBatches.reduce((acc, b) => acc + Number(b.goodQty || 0), 0);
    const rejectOutput = allBatches.reduce((acc, b) => acc + Number(b.rejectQty || 0), 0);
    const scrapOutput = allBatches.reduce((acc, b) => acc + Number(b.scrapQty || 0), 0);
    const completedBatchCountToday = allBatches.filter(
      (b) => b.status === NSProduction.EBatchStatus.COMPLETED || b.status === NSProduction.EBatchStatus.CLOSED,
    ).length;

    const allRequests = await this.materialRequestRepo.find();
    const allLots = await this.inventoryLotRepo.find();

    const allInspections = await this.qualityInspectionRepo.find();
    const activeHolds = await this.qualityHoldRepo.find({
      where: { status: NSQuality.EHoldStatus.ACTIVE },
      order: { createdDate: 'DESC' },
    });
    const pendingNcCount = await this.nonConformanceRepo.count({
      where: { dispositionStatus: NSQuality.EDispositionStatus.PENDING },
    });

    const [siteCount, factoryCount, lineCount, workCenterCount] = await Promise.all([
      this.siteRepo.count(),
      this.factoryRepo.count(),
      this.productionLineRepo.count(),
      this.workCenterRepo.count(),
    ]);

    const pendingApprovals = await this.approvalRequestRepo.find({
      where: { status: NSApproval.EStatus.PENDING },
      order: { createdDate: 'DESC' },
      take: 10,
    });

    const outboxErrors = await this.outboxMessageRepo.find({
      where: { status: In([NSOutbox.EStatus.FAILED, NSOutbox.EStatus.DEAD_LETTER]) },
      order: { createdDate: 'DESC' },
      take: 10,
    });

    return {
      productionOrders: {
        total: allOrders.length,
        draft: poDraft,
        released: poReleased,
        inProgress: poInProgress,
        completed: poCompleted,
        cancelled: poCancelled,
        recentOrders: orders.map((o) => ({
          id: o.id!,
          orderNo: o.orderNo,
          itemCode: null,
          recipeCode: o.recipeCode,
          status: o.status,
          plannedQty: Number(o.plannedQty),
          uom: o.uom,
          lineCode: o.lineCode,
          workCenterCode: o.workCenterCode,
          plannedStartAt: o.plannedStartAt ? o.plannedStartAt.toISOString() : null,
          releasedAt: o.releasedAt ? o.releasedAt.toISOString() : null,
        })),
      },
      batches: batchSummary,
      todayProduction: {
        plannedOutput,
        actualOutput,
        goodOutput,
        rejectOutput,
        scrapOutput,
        activeBatchCount: activeBatches.length,
        completedBatchCountToday,
      },
      materials: {
        requestSummary: {
          total: allRequests.length,
          draft: allRequests.filter((r) => r.status === NSMaterial.EMaterialRequestStatus.DRAFT).length,
          submitted: allRequests.filter((r) => r.status === NSMaterial.EMaterialRequestStatus.SUBMITTED).length,
          approved: allRequests.filter((r) => r.status === NSMaterial.EMaterialRequestStatus.APPROVED).length,
          closed: allRequests.filter((r) => r.status === NSMaterial.EMaterialRequestStatus.CLOSED).length,
          cancelled: allRequests.filter((r) => r.status === NSMaterial.EMaterialRequestStatus.CANCELLED).length,
        },
        inventoryLotSummary: {
          total: allLots.length,
          available: allLots.filter((l) => l.status === NSMaterial.EInventoryLotStatus.AVAILABLE).length,
          hold: allLots.filter((l) => l.status === NSMaterial.EInventoryLotStatus.HOLD).length,
          expired: allLots.filter((l) => l.status === NSMaterial.EInventoryLotStatus.EXPIRED).length,
          blocked: allLots.filter((l) => l.status === NSMaterial.EInventoryLotStatus.BLOCKED).length,
        },
      },
      quality: {
        inspectionSummary: {
          total: allInspections.length,
          draft: allInspections.filter((i) => i.status === NSQuality.EInspectionStatus.DRAFT).length,
          inProgress: allInspections.filter((i) => i.status === NSQuality.EInspectionStatus.IN_PROGRESS).length,
          completed: allInspections.filter((i) => i.status === NSQuality.EInspectionStatus.COMPLETED).length,
          passed: allInspections.filter((i) => i.result === NSQuality.EInspectionResult.PASS).length,
          failed: allInspections.filter((i) => i.result === NSQuality.EInspectionResult.FAIL).length,
          conditional: allInspections.filter((i) => i.result === NSQuality.EInspectionResult.CONDITIONAL).length,
        },
        activeHoldCount: activeHolds.length,
        pendingNcCount,
        activeHolds: activeHolds.map((h) => ({
          id: h.id!,
          batchId: h.batchId,
          batchNumber: null,
          reason: h.reason,
          status: h.status,
          createdDate: h.createdDate.toISOString(),
        })),
      },
      plantCapacity: {
        siteCount,
        factoryCount,
        lineCount,
        workCenterCount,
        todayCapacityMinutes: 1440,
      },
      alerts: {
        pendingApprovalsCount: pendingApprovals.length,
        activeQualityHoldsCount: activeHolds.length,
        outboxErrorsCount: outboxErrors.length,
        pendingApprovals: pendingApprovals.map((a) => ({
          id: a.id!,
          requestNo: a.requestNo,
          approvalType: a.approvalType,
          subjectType: a.subjectType,
          requestedBy: a.createdBy ?? 'SYSTEM',
          requestedAt: a.createdDate.toISOString(),
        })),
        outboxErrors: outboxErrors.map((o) => ({
          id: o.id!,
          eventType: o.eventType,
          aggregateType: o.aggregateType,
          attempts: o.attempts,
          lastError: o.lastError,
          status: o.status,
          createdDate: o.createdDate.toISOString(),
        })),
      },
      serverTime: new Date().toISOString(),
    };
  }
}
