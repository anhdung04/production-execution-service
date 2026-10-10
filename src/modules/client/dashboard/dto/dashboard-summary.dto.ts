import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RecentProductionOrderDto {
  @ApiProperty() id: string;
  @ApiProperty() orderNo: string;
  @ApiPropertyOptional() itemCode?: string | null;
  @ApiProperty() recipeCode: string;
  @ApiProperty() status: string;
  @ApiProperty() plannedQty: number;
  @ApiProperty() uom: string;
  @ApiPropertyOptional() lineCode?: string | null;
  @ApiPropertyOptional() workCenterCode?: string | null;
  @ApiPropertyOptional() plannedStartAt?: string | null;
  @ApiPropertyOptional() releasedAt?: string | null;
}

export class ProductionOrderSummaryDto {
  @ApiProperty() total: number;
  @ApiProperty() draft: number;
  @ApiProperty() released: number;
  @ApiProperty() inProgress: number;
  @ApiProperty() completed: number;
  @ApiProperty() cancelled: number;
  @ApiProperty({ type: [RecentProductionOrderDto] })
  recentOrders: RecentProductionOrderDto[];
}

export class ActiveBatchDto {
  @ApiProperty() id: string;
  @ApiProperty() batchNumber: string;
  @ApiProperty() productionOrderId: string;
  @ApiPropertyOptional() orderNo?: string | null;
  @ApiProperty() status: string;
  @ApiProperty() qcStatus: string;
  @ApiProperty() planQty: number;
  @ApiProperty() actualQty: number;
  @ApiProperty() goodQty: number;
  @ApiProperty() rejectQty: number;
  @ApiProperty() scrapQty: number;
  @ApiProperty() uom: string;
  @ApiPropertyOptional() updatedDate?: string | null;
}

export class BatchSummaryDto {
  @ApiProperty() total: number;
  @ApiProperty() planned: number;
  @ApiProperty() ready: number;
  @ApiProperty() dispatched: number;
  @ApiProperty() running: number;
  @ApiProperty() paused: number;
  @ApiProperty() hold: number;
  @ApiProperty() completed: number;
  @ApiProperty() closed: number;
  @ApiProperty() cancelled: number;
  @ApiProperty({ type: [ActiveBatchDto] })
  activeBatches: ActiveBatchDto[];
}

export class ProductionTodaySummaryDto {
  @ApiProperty() plannedOutput: number;
  @ApiProperty() actualOutput: number;
  @ApiProperty() goodOutput: number;
  @ApiProperty() rejectOutput: number;
  @ApiProperty() scrapOutput: number;
  @ApiProperty() activeBatchCount: number;
  @ApiProperty() completedBatchCountToday: number;
}

export class MaterialRequestCountSummaryDto {
  @ApiProperty() total: number;
  @ApiProperty() draft: number;
  @ApiProperty() submitted: number;
  @ApiProperty() approved: number;
  @ApiProperty() closed: number;
  @ApiProperty() cancelled: number;
}

export class InventoryLotCountSummaryDto {
  @ApiProperty() total: number;
  @ApiProperty() available: number;
  @ApiProperty() hold: number;
  @ApiProperty() expired: number;
  @ApiProperty() blocked: number;
}

export class MaterialStatusSummaryDto {
  @ApiProperty({ type: MaterialRequestCountSummaryDto })
  requestSummary: MaterialRequestCountSummaryDto;

  @ApiProperty({ type: InventoryLotCountSummaryDto })
  inventoryLotSummary: InventoryLotCountSummaryDto;
}

export class ActiveQualityHoldDto {
  @ApiProperty() id: string;
  @ApiProperty() batchId: string;
  @ApiPropertyOptional() batchNumber?: string | null;
  @ApiProperty() reason: string;
  @ApiProperty() status: string;
  @ApiProperty() createdDate: string;
}

export class QualityInspectionCountSummaryDto {
  @ApiProperty() total: number;
  @ApiProperty() draft: number;
  @ApiProperty() inProgress: number;
  @ApiProperty() completed: number;
  @ApiProperty() passed: number;
  @ApiProperty() failed: number;
  @ApiProperty() conditional: number;
}

export class QualityStatusSummaryDto {
  @ApiProperty({ type: QualityInspectionCountSummaryDto })
  inspectionSummary: QualityInspectionCountSummaryDto;

  @ApiProperty() activeHoldCount: number;
  @ApiProperty() pendingNcCount: number;
  @ApiProperty({ type: [ActiveQualityHoldDto] })
  activeHolds: ActiveQualityHoldDto[];
}

export class PlantCapacitySummaryDto {
  @ApiProperty() siteCount: number;
  @ApiProperty() factoryCount: number;
  @ApiProperty() lineCount: number;
  @ApiProperty() workCenterCount: number;
  @ApiProperty() todayCapacityMinutes: number;
}

export class PendingApprovalItemDto {
  @ApiProperty() id: string;
  @ApiProperty() requestNo: string;
  @ApiProperty() approvalType: string;
  @ApiProperty() subjectType: string;
  @ApiProperty() requestedBy: string;
  @ApiProperty() requestedAt: string;
}

export class OutboxErrorItemDto {
  @ApiProperty() id: string;
  @ApiProperty() eventType: string;
  @ApiProperty() aggregateType: string;
  @ApiProperty() attempts: number;
  @ApiPropertyOptional() lastError?: string | null;
  @ApiProperty() status: string;
  @ApiProperty() createdDate: string;
}

export class AlertsExceptionsSummaryDto {
  @ApiProperty() pendingApprovalsCount: number;
  @ApiProperty() activeQualityHoldsCount: number;
  @ApiProperty() outboxErrorsCount: number;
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
