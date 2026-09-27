import { ApiProperty } from '@nestjs/swagger';

export class RecentProductionOrderDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  orderNo: string;

  @ApiProperty({ nullable: true })
  itemCode?: string | null;

  @ApiProperty()
  recipeCode: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  plannedQty: number;

  @ApiProperty()
  uom: string;

  @ApiProperty({ nullable: true })
  lineCode?: string | null;

  @ApiProperty({ nullable: true })
  workCenterCode?: string | null;

  @ApiProperty({ nullable: true })
  plannedStartAt?: Date | null;

  @ApiProperty({ nullable: true })
  releasedAt?: Date | null;
}

export class ProductionOrderSummaryDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  draft: number;

  @ApiProperty()
  released: number;

  @ApiProperty()
  inProgress: number;

  @ApiProperty()
  completed: number;

  @ApiProperty()
  cancelled: number;

  @ApiProperty({ type: [RecentProductionOrderDto] })
  recentOrders: RecentProductionOrderDto[];
}

export class ActiveBatchDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  batchNumber: string;

  @ApiProperty()
  productionOrderId: string;

  @ApiProperty({ nullable: true })
  orderNo?: string | null;

  @ApiProperty()
  status: string;

  @ApiProperty()
  qcStatus: string;

  @ApiProperty()
  planQty: number;

  @ApiProperty()
  actualQty: number;

  @ApiProperty()
  goodQty: number;

  @ApiProperty()
  rejectQty: number;

  @ApiProperty()
  scrapQty: number;

  @ApiProperty()
  uom: string;

  @ApiProperty({ nullable: true })
  updatedDate?: Date | null;
}

export class BatchSummaryDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  planned: number;

  @ApiProperty()
  ready: number;

  @ApiProperty()
  dispatched: number;

  @ApiProperty()
  running: number;

  @ApiProperty()
  paused: number;

  @ApiProperty()
  hold: number;

  @ApiProperty()
  completed: number;

  @ApiProperty()
  closed: number;

  @ApiProperty()
  cancelled: number;

  @ApiProperty({ type: [ActiveBatchDto] })
  activeBatches: ActiveBatchDto[];
}

export class ProductionTodaySummaryDto {
  @ApiProperty()
  plannedOutput: number;

  @ApiProperty()
  actualOutput: number;

  @ApiProperty()
  goodOutput: number;

  @ApiProperty()
  rejectOutput: number;

  @ApiProperty()
  scrapOutput: number;

  @ApiProperty()
  activeBatchCount: number;

  @ApiProperty()
  completedBatchCountToday: number;
}

export class MaterialStatusSummaryDto {
  @ApiProperty()
  requestSummary: {
    total: number;
    draft: number;
    submitted: number;
    approved: number;
    closed: number;
    cancelled: number;
  };

  @ApiProperty()
  inventoryLotSummary: {
    total: number;
    available: number;
    hold: number;
    expired: number;
    blocked: number;
  };
}

export class ActiveQualityHoldDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  batchId: string;

  @ApiProperty({ nullable: true })
  batchNumber?: string | null;

  @ApiProperty()
  reason: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  createdDate: Date;
}

export class QualityStatusSummaryDto {
  @ApiProperty()
  inspectionSummary: {
    total: number;
    draft: number;
    inProgress: number;
    completed: number;
    passed: number;
    failed: number;
    conditional: number;
  };

  @ApiProperty()
  activeHoldCount: number;

  @ApiProperty()
  pendingNcCount: number;

  @ApiProperty({ type: [ActiveQualityHoldDto] })
  activeHolds: ActiveQualityHoldDto[];
}

export class PlantCapacitySummaryDto {
  @ApiProperty()
  siteCount: number;

  @ApiProperty()
  factoryCount: number;

  @ApiProperty()
  lineCount: number;

  @ApiProperty()
  workCenterCount: number;

  @ApiProperty()
  todayCapacityMinutes: number;
}

export class PendingApprovalItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  requestNo: string;

  @ApiProperty()
  approvalType: string;

  @ApiProperty()
  subjectType: string;

  @ApiProperty()
  requestedBy: string;

  @ApiProperty()
  requestedAt: Date;
}

export class OutboxErrorItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  eventType: string;

  @ApiProperty()
  aggregateType: string;

  @ApiProperty()
  attempts: number;

  @ApiProperty({ nullable: true })
  lastError?: string | null;

  @ApiProperty()
  status: string;

  @ApiProperty()
  createdDate: Date;
}

export class AlertsExceptionsSummaryDto {
  @ApiProperty()
  pendingApprovalsCount: number;

  @ApiProperty()
  activeQualityHoldsCount: number;

  @ApiProperty()
  outboxErrorsCount: number;

  @ApiProperty({ type: [PendingApprovalItemDto] })
  pendingApprovals: PendingApprovalItemDto[];

  @ApiProperty({ type: [OutboxErrorItemDto] })
  outboxErrors: OutboxErrorItemDto[];
}

export class DashboardSummaryResponseDto {
  @ApiProperty({ type: ProductionOrderSummaryDto })
  productionOrders: ProductionOrderSummaryDto;

  @ApiProperty({ type: BatchSummaryDto })
  batches: BatchSummaryDto;

  @ApiProperty({ type: ProductionTodaySummaryDto })
  todayProduction: ProductionTodaySummaryDto;

  @ApiProperty({ type: MaterialStatusSummaryDto })
  materials: MaterialStatusSummaryDto;

  @ApiProperty({ type: QualityStatusSummaryDto })
  quality: QualityStatusSummaryDto;

  @ApiProperty({ type: PlantCapacitySummaryDto })
  plantCapacity: PlantCapacitySummaryDto;

  @ApiProperty({ type: AlertsExceptionsSummaryDto })
  alerts: AlertsExceptionsSummaryDto;

  @ApiProperty()
  serverTime: string;
}
