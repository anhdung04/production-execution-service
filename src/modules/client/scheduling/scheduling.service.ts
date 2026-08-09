import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSAudit, NSProduction } from '~/common/enums';
import {
  AuditEventRepo,
  BatchRepo,
  ProductionLineRepo,
  ProductionOrderRepo,
  ProductionScheduleEntity,
  ProductionScheduleRepo,
  ShiftCalendarRepo,
} from '~/domains/primary';
import { assertProductionOrderAssigned } from '../production/domain/release-order';
import {
  CreateProductionScheduleDto,
  ProductionLineScheduleQueryDto,
  ScheduleBatchDto,
} from './dto';
import {
  assertIntervalFitsShiftWindow,
  getShiftWindow,
} from './scheduling.helper';

@Injectable()
export class SchedulingService {
  constructor(
    @InjectRepo(BatchRepo) private readonly batchRepo: BatchRepo,
    @InjectRepo(ProductionOrderRepo)
    private readonly productionOrderRepo: ProductionOrderRepo,
    @InjectRepo(ProductionLineRepo)
    private readonly productionLineRepo: ProductionLineRepo,
    @InjectRepo(ShiftCalendarRepo)
    private readonly shiftCalendarRepo: ShiftCalendarRepo,
    @InjectRepo(ProductionScheduleRepo)
    private readonly productionScheduleRepo: ProductionScheduleRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
  ) {}

  create(dto: CreateProductionScheduleDto): Promise<ProductionScheduleEntity> {
    return this.schedule(dto.batchId, dto, false);
  }

  assign(
    batchId: string,
    dto: ScheduleBatchDto,
  ): Promise<ProductionScheduleEntity> {
    return this.schedule(batchId, dto, true);
  }

  async findLineSchedule(
    productionLineId: string,
    query: ProductionLineScheduleQueryDto,
  ): Promise<ProductionScheduleEntity[]> {
    const from = new Date(query.from);
    const to = new Date(query.to);
    if (from >= to) {
      throw new BusinessException('from must be before to');
    }
    const line = await this.productionLineRepo.findOne({
      where: { id: productionLineId },
    });
    if (!line) {
      throw new BusinessException(
        `Production line "${productionLineId}" not found`,
      );
    }
    return this.productionScheduleRepo.findByLineAndRange(
      productionLineId,
      from,
      to,
    );
  }

  @DefTransaction()
  private async schedule(
    batchId: string,
    dto: ScheduleBatchDto,
    allowReschedule: boolean,
  ): Promise<ProductionScheduleEntity> {
    const batch = await this.batchRepo.findForUpdateById(batchId);
    if (!batch) {
      throw new BusinessException(`Batch "${batchId}" not found`);
    }

    const order = await this.productionOrderRepo.findForUpdateById(
      batch.productionOrderId,
    );
    if (!order) {
      throw new BusinessException(
        `Production order "${batch.productionOrderId}" not found`,
      );
    }
    if (
      order.status !== NSProduction.EOrderStatus.DRAFT ||
      order.isFrozen
    ) {
      throw new BusinessException(
        'Only a non-frozen DRAFT production order can be scheduled',
      );
    }
    assertProductionOrderAssigned(order);

    const existing =
      await this.productionScheduleRepo.findForUpdateByBatchId(batchId);
    if (existing && !allowReschedule) {
      throw new BusinessException(`Batch "${batchId}" is already scheduled`);
    }
    if (
      existing &&
      existing.status !== NSProduction.EScheduleStatus.CONFIRMED
    ) {
      throw new BusinessException(
        `Schedule "${existing.id}" cannot be changed from status "${existing.status}"`,
      );
    }

    const line = await this.productionLineRepo.findForUpdateById(
      order.productionLineId!,
    );
    if (!line?.isActive) {
      throw new BusinessException('Assigned production line is not active');
    }

    const calendar = await this.shiftCalendarRepo.findOne({
      where: { id: dto.shiftCalendarId },
      relations: [
        'shift',
        'shift.workCenter',
        'shift.workCenter.productionLine',
        'shift.workCenter.productionLine.factory',
        'shift.workCenter.productionLine.factory.site',
      ],
    });
    const shift = calendar?.shift;
    const workCenter = shift?.workCenter;
    const productionLine = workCenter?.productionLine;
    const factory = productionLine?.factory;
    const site = factory?.site;
    if (
      !calendar ||
      !shift?.isActive ||
      !workCenter?.isActive ||
      !productionLine?.isActive ||
      !factory?.isActive ||
      !site?.isActive
    ) {
      throw new BusinessException(
        'Shift calendar requires an active organization hierarchy',
      );
    }
    if (
      calendar.shiftId !== order.shiftId ||
      shift.id !== order.shiftId ||
      shift.workCenterId !== order.workCenterId ||
      workCenter.id !== order.workCenterId ||
      workCenter.productionLineId !== order.productionLineId ||
      productionLine.id !== order.productionLineId ||
      productionLine.factoryId !== order.factoryId ||
      factory.id !== order.factoryId ||
      factory.siteId !== order.siteId ||
      site.id !== order.siteId
    ) {
      throw new BusinessException(
        'Shift calendar hierarchy does not match the production order assignment',
      );
    }

    const plannedStartAt = new Date(dto.plannedStartAt);
    const plannedEndAt = new Date(dto.plannedEndAt);
    const window = getShiftWindow({
      workingDate: calendar.workingDate,
      startTime: shift.startTime,
      endTime: shift.endTime,
      crossesMidnight: shift.crossesMidnight,
      timezone: site.timezone,
    });
    assertIntervalFitsShiftWindow(plannedStartAt, plannedEndAt, window);

    const overlaps = await this.productionScheduleRepo.findOverlapping(
      line.id!,
      plannedStartAt,
      plannedEndAt,
      existing?.id,
    );
    if (overlaps.length) {
      throw new BusinessException(
        'Planned interval overlaps another schedule on the production line',
      );
    }

    const scheduledMinutes =
      await this.productionScheduleRepo.getScheduledMinutes(
        calendar.id!,
        existing?.id,
      );
    const requestedMinutes =
      (plannedEndAt.getTime() - plannedStartAt.getTime()) / 60_000;
    if (scheduledMinutes + requestedMinutes > calendar.capacityMinutes) {
      throw new BusinessException(
        `Shift calendar capacity of ${calendar.capacityMinutes} minutes would be exceeded`,
      );
    }

    const saved = await this.productionScheduleRepo.save({
      ...(existing?.id ? { id: existing.id } : {}),
      batchId,
      productionLineId: line.id!,
      shiftCalendarId: calendar.id!,
      plannedStartAt,
      plannedEndAt,
      priority: dto.priority ?? existing?.priority ?? 0,
      status: NSProduction.EScheduleStatus.CONFIRMED,
    });

    await this.recomputeOrderEnvelope(order.id!);
    await this.auditEventRepo.record({
      action: existing
        ? NSAudit.EAction.BATCH_RESCHEDULED
        : NSAudit.EAction.BATCH_SCHEDULED,
      subjectType: 'BATCH',
      subjectId: batchId,
      metadata: {
        productionOrderId: order.id!,
        productionScheduleId: saved.id!,
        productionLineId: saved.productionLineId,
        shiftCalendarId: saved.shiftCalendarId,
        plannedStartAt: saved.plannedStartAt.toISOString(),
        plannedEndAt: saved.plannedEndAt.toISOString(),
        priority: saved.priority,
      },
    });
    return saved;
  }

  private async recomputeOrderEnvelope(
    productionOrderId: string,
  ): Promise<void> {
    const schedules =
      await this.productionScheduleRepo.findByOrder(productionOrderId);
    const active = schedules.filter(
      (schedule) =>
        schedule.status !== NSProduction.EScheduleStatus.CANCELLED,
    );
    const plannedStartAt = active.length
      ? new Date(
          Math.min(...active.map((schedule) => schedule.plannedStartAt.getTime())),
        )
      : null;
    const plannedEndAt = active.length
      ? new Date(
          Math.max(...active.map((schedule) => schedule.plannedEndAt.getTime())),
        )
      : null;
    await this.productionOrderRepo.update(productionOrderId, {
      plannedStartAt,
      plannedEndAt,
    });
  }
}
