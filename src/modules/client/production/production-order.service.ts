import { Injectable } from "@nestjs/common";
import { DefTransaction, InjectRepo } from "ape-nestjs-typeorm3-kit";
import { nanoid } from "nanoid";
import { BusinessException } from "~/@systems/exceptions";
import { NSAudit, NSOutbox, NSProduction, NSRecipe } from "~/common/enums";
import {
  AuditEventRepo,
  BatchRepo,
  ItemRepo,
  OrderMaterialRepo,
  OutboxMessageRepo,
  ProductionOrderEntity,
  ProductionOrderOperationRepo,
  ProductionOrderRepo,
  ProductionOrderResourceRepo,
  ProductionScheduleRepo,
  RecipeRepo,
  ShiftRepo,
} from "~/domains/primary";
import { generateBatches } from "./domain/batch-generation";
import { computeExplosion } from "./domain/recipe-explosion";
import {
  assertCanRelease,
  assertReleasePrerequisites,
  buildProductionOrderReleasedPayload,
} from "./domain/release-order";
import {
  BatchResponseDto,
  CreateProductionOrderDto,
  CreateProductionOrderResponseDto,
  OrderMaterialResponseDto,
} from "./dto/create-production-order.dto";
import { AssignProductionOrderDto } from "./dto/assign-production-order.dto";
import { ReleaseProductionOrderResponseDto } from "./dto/release-production-order.dto";

@Injectable()
export class ProductionOrderService {
  constructor(
    @InjectRepo(ProductionOrderRepo)
    private readonly productionOrderRepo: ProductionOrderRepo,
    @InjectRepo(OrderMaterialRepo)
    private readonly orderMaterialRepo: OrderMaterialRepo,
    @InjectRepo(ProductionOrderOperationRepo)
    private readonly productionOrderOperationRepo: ProductionOrderOperationRepo,
    @InjectRepo(ProductionOrderResourceRepo)
    private readonly productionOrderResourceRepo: ProductionOrderResourceRepo,
    @InjectRepo(BatchRepo)
    private readonly batchRepo: BatchRepo,
    @InjectRepo(OutboxMessageRepo)
    private readonly outboxMessageRepo: OutboxMessageRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
    @InjectRepo(ItemRepo) private readonly itemRepo: ItemRepo,
    @InjectRepo(RecipeRepo) private readonly recipeRepo: RecipeRepo,
    @InjectRepo(ShiftRepo) private readonly shiftRepo: ShiftRepo,
    @InjectRepo(ProductionScheduleRepo)
    private readonly productionScheduleRepo: ProductionScheduleRepo,
  ) {}

  async findAll(): Promise<ProductionOrderEntity[]> {
    return this.productionOrderRepo.find({
      order: { createdDate: 'DESC' },
      relations: ['item'],
    });
  }

  async findById(id: string) {
    const order = await this.productionOrderRepo.findOne({
      where: { id },
      relations: ['item'],
    });
    if (!order) {
      throw new BusinessException(`Production order "${id}" not found`);
    }
    const operations = await this.productionOrderOperationRepo.find({
      where: { productionOrderId: id },
      order: { sequenceNo: 'ASC' },
    });
    const materials = await this.orderMaterialRepo.find({
      where: { productionOrderId: id },
      order: { lineNo: 'ASC' },
    });
    const resources = await this.productionOrderResourceRepo.find({
      where: { productionOrderId: id },
      order: { lineNo: 'ASC' },
    });
    const batches = await this.batchRepo.find({
      where: { productionOrderId: id },
      order: { batchNumber: 'ASC' },
    });
    const schedules = await this.productionScheduleRepo.findByOrder(id);

    return {
      ...order,
      operations,
      materials,
      resources,
      batches,
      schedules,
    };
  }

  @DefTransaction()
  async create(
    dto: CreateProductionOrderDto,
  ): Promise<CreateProductionOrderResponseDto> {
    if (dto.plannedQty <= 0) {
      throw new BusinessException("plannedQty must be > 0");
    }

    const item = await this.itemRepo.findOne({
      where: { code: dto.itemCode },
      relations: ["uomConversions"],
    });
    if (!item) {
      throw new BusinessException(`Item "${dto.itemCode}" not found`);
    }

    const recipe = await this.recipeRepo.findRoutingVersionForUpdate(
      dto.recipeCode,
      dto.recipeVersion,
    );
    if (!recipe) {
      throw new BusinessException(
        `Recipe "${dto.recipeCode}" version ${dto.recipeVersion} not found`,
      );
    }

    const effectiveAt = dto.plannedStartAt
      ? new Date(dto.plannedStartAt)
      : new Date();
    if (recipe.status !== NSRecipe.EStatus.ACTIVE) {
      throw new BusinessException(
        `Recipe "${dto.recipeCode}" v${dto.recipeVersion} must be ACTIVE`,
      );
    }
    if (
      (recipe.effectiveFrom &&
        effectiveAt.getTime() < recipe.effectiveFrom.getTime()) ||
      (recipe.effectiveTo && effectiveAt.getTime() > recipe.effectiveTo.getTime())
    ) {
      throw new BusinessException(
        `Recipe "${dto.recipeCode}" v${dto.recipeVersion} is not effective at ${effectiveAt.toISOString()}`,
      );
    }

    const primaryOutputs = (recipe.outputs ?? []).filter(
      (output) => output.type === NSRecipe.EOutputType.PRIMARY,
    );
    if (primaryOutputs.length !== 1) {
      throw new BusinessException(
        `Recipe "${dto.recipeCode}" v${dto.recipeVersion} must contain exactly one PRIMARY output`,
      );
    }
    const primaryOutput = primaryOutputs[0];
    const outputMatches =
      primaryOutput.itemId === item.id ||
      primaryOutput.item?.code === dto.itemCode;
    if (!outputMatches) {
      throw new BusinessException(
        `Recipe "${dto.recipeCode}" v${dto.recipeVersion} output item does not match item "${dto.itemCode}"`,
      );
    }

    const orderNo = this.generateOrderNo();
    const finishedLotNumber =
      dto.finishedLotNumber?.trim() || this.generateFinishedLotNumber();

    const order = await this.productionOrderRepo.save({
      orderNo,
      status: NSProduction.EOrderStatus.DRAFT,
      itemId: item.id!,
      recipeId: recipe.id!,
      recipeHeaderId: recipe.recipeHeaderId,
      recipeCode: recipe.code,
      recipeVersion: recipe.versionNo,
      recipeContentHash: recipe.contentHash,
      plannedQty: dto.plannedQty,
      uom: dto.uom,
      finishedLotNumber,
      lineCode: dto.lineCode,
      plannedStartAt: dto.plannedStartAt ? new Date(dto.plannedStartAt) : null,
      plannedEndAt: dto.plannedEndAt ? new Date(dto.plannedEndAt) : null,
      isFrozen: false,
      scadaDispatchStatus: NSProduction.EDispatchStatus.PENDING,
    });

    const explosion = computeExplosion({
      plannedQty: dto.plannedQty,
      orderUom: dto.uom,
      outputItem: item,
      recipe,
    });

    const savedOperations = await this.productionOrderOperationRepo.saves(
      explosion.operations.map((operation) => ({
        productionOrderId: order.id!,
        ...operation,
      })),
    );
    const operationIdBySourceId = new Map(
      savedOperations
        .filter((operation) => operation.sourceRecipeOperationId)
        .map((operation) => [
          operation.sourceRecipeOperationId!,
          operation.id!,
        ]),
    );

    const savedMaterials = await this.orderMaterialRepo.saves(
      explosion.materials.map((line) => ({
        productionOrderId: order.id!,
        productionOrderOperationId: line.sourceRecipeOperationId
          ? operationIdBySourceId.get(line.sourceRecipeOperationId) ?? null
          : null,
        sourceRecipeOperationMaterialId:
          line.sourceRecipeOperationMaterialId,
        sourceRecipeOutputId: line.sourceRecipeOutputId,
        operationCode: line.operationCode,
        operationSequenceNo: line.operationSequenceNo,
        sourceLineNo: line.sourceLineNo,
        scrapPercent: line.scrapPercent,
        itemId: line.itemId,
        itemCode: line.itemCode,
        itemName: line.itemName,
        lineType: line.lineType,
        planQty: line.planQty,
        actualQty: 0,
        uom: line.uom,
        lineNo: line.lineNo,
      })),
    );

    await this.productionOrderResourceRepo.saves(
      explosion.resources.map((resource) => {
        const productionOrderOperationId = operationIdBySourceId.get(
          resource.sourceRecipeOperationId,
        );
        if (!productionOrderOperationId) {
          throw new BusinessException(
            `Snapshot operation "${resource.operationCode}" was not saved`,
          );
        }
        return {
          productionOrderId: order.id!,
          productionOrderOperationId,
          sourceRecipeOperationResourceId:
            resource.sourceRecipeOperationResourceId,
          lineNo: resource.lineNo,
          resourceId: resource.resourceId,
          resourceCode: resource.resourceCode,
          resourceName: resource.resourceName,
          resourceType: resource.resourceType,
          planQty: resource.planQty,
          actualQty: resource.actualQty,
          uom: resource.uom,
          plannedSetupMinutes: resource.plannedSetupMinutes,
          plannedRunMinutes: resource.plannedRunMinutes,
        };
      }),
    );

    const plannedBatches = generateBatches({
      plannedQty: dto.plannedQty,
      batchSize: dto.batchSize,
    });

    const savedBatches = await this.batchRepo.saves(
      plannedBatches.map((b) => ({
        productionOrderId: order.id!,
        batchNumber: b.batchNumber,
        status: NSProduction.EBatchStatus.PLANNED,
        planQty: b.planQty,
        actualQty: 0,
        uom: dto.uom,
      })),
    );

    const materials: OrderMaterialResponseDto[] = savedMaterials.map((m) => ({
      id: m.id!,
      itemId: m.itemId,
      itemCode: m.itemCode,
      itemName: m.itemName,
      lineType: m.lineType,
      planQty: Number(m.planQty),
      actualQty: Number(m.actualQty),
      uom: m.uom,
      lineNo: m.lineNo,
    }));

    const batches: BatchResponseDto[] = savedBatches.map((b) => ({
      id: b.id!,
      batchNumber: b.batchNumber,
      status: b.status,
      planQty: Number(b.planQty),
      actualQty: Number(b.actualQty),
      uom: b.uom,
    }));

    return {
      id: order.id!,
      orderNo: order.orderNo,
      status: order.status,
      plannedQty: Number(order.plannedQty),
      uom: order.uom,
      itemId: order.itemId,
      recipeId: order.recipeId,
      recipeCode: order.recipeCode,
      recipeVersion: order.recipeVersion,
      lineCode: order.lineCode ?? null,
      finishedLotNumber: order.finishedLotNumber,
      plannedStartAt: order.plannedStartAt ?? null,
      plannedEndAt: order.plannedEndAt ?? null,
      materials,
      batches,
    };
  }

  @DefTransaction()
  async assignOrganization(
    id: string,
    dto: AssignProductionOrderDto,
  ): Promise<ProductionOrderEntity> {
    const order = await this.productionOrderRepo.findForUpdateById(id);
    if (!order) {
      throw new BusinessException(`Production order "${id}" not found`);
    }
    if (
      order.status !== NSProduction.EOrderStatus.DRAFT ||
      order.isFrozen
    ) {
      throw new BusinessException(
        'Only a non-frozen DRAFT production order can be assigned',
      );
    }

    const schedules = await this.productionScheduleRepo.findByOrder(id);
    if (schedules.length) {
      throw new BusinessException(
        'Production order assignment cannot change after scheduling',
      );
    }

    const shift = await this.shiftRepo.findOne({
      where: { id: dto.shiftId },
      relations: [
        'workCenter',
        'workCenter.productionLine',
        'workCenter.productionLine.factory',
        'workCenter.productionLine.factory.site',
      ],
    });
    const workCenter = shift?.workCenter;
    const productionLine = workCenter?.productionLine;
    const factory = productionLine?.factory;
    const site = factory?.site;
    if (
      !shift?.isActive ||
      !workCenter?.isActive ||
      !productionLine?.isActive ||
      !factory?.isActive ||
      !site?.isActive ||
      shift.id !== dto.shiftId ||
      shift.workCenterId !== dto.workCenterId ||
      workCenter.id !== dto.workCenterId ||
      workCenter.productionLineId !== dto.productionLineId ||
      productionLine.id !== dto.productionLineId ||
      productionLine.factoryId !== dto.factoryId ||
      factory.id !== dto.factoryId ||
      factory.siteId !== dto.siteId ||
      site.id !== dto.siteId
    ) {
      throw new BusinessException(
        'Organization assignment must be an exact active Site → Factory → ProductionLine → WorkCenter → Shift hierarchy',
      );
    }

    const routingOperations = await this.productionOrderOperationRepo.find({
      where: { productionOrderId: order.id! },
    });
    const incompatibleOperation = routingOperations.find(
      (operation) =>
        operation.workCenterId &&
        operation.workCenterId !== workCenter.id,
    );
    if (incompatibleOperation) {
      throw new BusinessException(
        `Routing operation "${incompatibleOperation.operationCode}" requires work center "${incompatibleOperation.workCenterCode ?? incompatibleOperation.workCenterId}"`,
      );
    }

    order.siteId = site.id!;
    order.siteCode = site.code;
    order.factoryId = factory.id!;
    order.factoryCode = factory.code;
    order.productionLineId = productionLine.id!;
    order.lineCode = productionLine.code;
    order.workCenterId = workCenter.id!;
    order.workCenterCode = workCenter.code;
    order.shiftId = shift.id!;
    order.shiftCode = shift.code;
    const saved = await this.productionOrderRepo.save(order);

    await this.auditEventRepo.record({
      action: NSAudit.EAction.PRODUCTION_ORDER_ASSIGNED,
      subjectType: 'PRODUCTION_ORDER',
      subjectId: saved.id!,
      metadata: {
        siteId: saved.siteId!,
        siteCode: saved.siteCode!,
        factoryId: saved.factoryId!,
        factoryCode: saved.factoryCode!,
        productionLineId: saved.productionLineId!,
        lineCode: saved.lineCode!,
        workCenterId: saved.workCenterId!,
        workCenterCode: saved.workCenterCode!,
        shiftId: saved.shiftId!,
        shiftCode: saved.shiftCode!,
      },
    });
    return saved;
  }

  @DefTransaction()
  async release(id: string): Promise<ReleaseProductionOrderResponseDto> {
    const order = await this.productionOrderRepo.findForUpdateById(id);
    if (!order) {
      throw new BusinessException(`Production order "${id}" not found`);
    }

    assertCanRelease(order.status);

    const releasedAt = new Date();
    const operations = await this.productionOrderOperationRepo.find({
      where: { productionOrderId: order.id! },
      order: { sequenceNo: "ASC" },
    });
    const materials = await this.orderMaterialRepo.find({
      where: { productionOrderId: order.id! },
      order: { lineNo: "ASC" },
    });
    const resources = await this.productionOrderResourceRepo.find({
      where: { productionOrderId: order.id! },
      order: { productionOrderOperationId: "ASC", lineNo: "ASC" },
    });
    const batches = await this.batchRepo.find({
      where: { productionOrderId: order.id! },
      order: { batchNumber: "ASC" },
    });
    batches.sort((a, b) =>
      a.batchNumber.localeCompare(b.batchNumber),
    );
    const batchNumbers = batches.map((b) => b.batchNumber);
    const schedules = await this.productionScheduleRepo.findByOrder(order.id!);
    assertReleasePrerequisites(
      order,
      batches.map((batch) => ({ id: batch.id! })),
      schedules.map((schedule) => ({
        batchId: schedule.batchId,
        status: schedule.status,
      })),
    );
    const releasedBatches = batches.map((batch) => {
      const schedule = schedules.find(
        (candidate) => candidate.batchId === batch.id,
      )!;
      return {
        batchId: batch.id!,
        batchNumber: batch.batchNumber,
        plannedQty: Number(batch.planQty),
        plannedStartAt: schedule.plannedStartAt.toISOString(),
        plannedEndAt: schedule.plannedEndAt.toISOString(),
        shiftCode: order.shiftCode!,
      };
    });

    const payload = buildProductionOrderReleasedPayload({
      orderId: order.id!,
      orderNo: order.orderNo,
      itemId: order.itemId,
      recipeHeaderId: order.recipeHeaderId,
      recipeVersionId: order.recipeId,
      recipeContentHash: order.recipeContentHash,
      recipeCode: order.recipeCode,
      recipeVersion: order.recipeVersion,
      plannedQty: Number(order.plannedQty),
      uom: order.uom,
      lineCode: order.lineCode,
      siteCode: order.siteCode,
      factoryCode: order.factoryCode,
      workCenterCode: order.workCenterCode,
      shiftCode: order.shiftCode,
      finishedLotNumber: order.finishedLotNumber,
      batchNumbers,
      batches: releasedBatches,
      operations: operations.map((operation) => ({
        id: operation.id!,
        sequenceNo: operation.sequenceNo,
        operationCode: operation.operationCode,
        name: operation.name,
        workCenterId: operation.workCenterId,
        workCenterCode: operation.workCenterCode,
        plannedSetupMinutes: Number(operation.plannedSetupMinutes),
        plannedRunMinutes: Number(operation.plannedRunMinutes),
      })),
      materials: materials.map((material) => ({
        productionOrderOperationId:
          material.productionOrderOperationId ?? null,
        lineNo: material.lineNo,
        sourceLineNo: material.sourceLineNo ?? null,
        itemId: material.itemId,
        itemCode: material.itemCode,
        itemName: material.itemName,
        lineType: material.lineType,
        planQty: Number(material.planQty),
        actualQty: Number(material.actualQty),
        uom: material.uom,
        scrapPercent: Number(material.scrapPercent),
      })),
      resources: resources.map((resource) => ({
        productionOrderOperationId: resource.productionOrderOperationId,
        lineNo: resource.lineNo,
        resourceId: resource.resourceId,
        resourceCode: resource.resourceCode,
        resourceName: resource.resourceName,
        resourceType: resource.resourceType,
        planQty: Number(resource.planQty),
        actualQty: Number(resource.actualQty),
        uom: resource.uom,
        plannedSetupMinutes: Number(resource.plannedSetupMinutes),
        plannedRunMinutes: Number(resource.plannedRunMinutes),
      })),
      releasedAt,
    });

    order.status = NSProduction.EOrderStatus.RELEASED;
    order.isFrozen = true;
    order.releasedAt = releasedAt; //

    const savedOrder = await this.productionOrderRepo.save(order);
    const releasedScheduleCount =
      await this.productionScheduleRepo.updateStatusAtomic(
        schedules.map((schedule) => schedule.id!),
        NSProduction.EScheduleStatus.CONFIRMED,
        NSProduction.EScheduleStatus.RELEASED,
      );
    if (releasedScheduleCount !== schedules.length) {
      throw new BusinessException(
        'One or more production schedules changed during release',
      );
    }

    const outbox = await this.outboxMessageRepo.save({
      eventType: NSOutbox.EEventType.PRODUCTION_ORDER_RELEASED,
      aggregateType: NSOutbox.EAggregateType.PRODUCTION_ORDER,
      aggregateId: savedOrder.id!,
      payload: { ...payload },
      status: NSOutbox.EStatus.PENDING,
      attempts: 0,
      lastError: null,
      processedAt: null,
      nextAttemptAt: null,
      lockedAt: null,
      lockToken: null,
      deadLetteredAt: null,
    });
    await this.auditEventRepo.record({
      action: NSAudit.EAction.PRODUCTION_ORDER_RELEASED,
      subjectType: 'PRODUCTION_ORDER',
      subjectId: savedOrder.id!,
      metadata: {
        orderNo: savedOrder.orderNo,
        outboxMessageId: outbox.id!,
        batchCount: batchNumbers.length,
      },
    });

    return {
      id: savedOrder.id!,
      orderNo: savedOrder.orderNo,
      status: savedOrder.status,
      isFrozen: savedOrder.isFrozen,
      releasedAt: savedOrder.releasedAt!,
      scadaDispatchStatus: savedOrder.scadaDispatchStatus,
      outboxMessageId: outbox.id!,
      outboxEventType: outbox.eventType,
      outboxStatus: outbox.status,
      batchCount: batchNumbers.length,
    };
  }

  private generateOrderNo(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    return `PO-${date}-${nanoid(8).toUpperCase()}`;
  }

  private generateFinishedLotNumber(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    return `LOT-${date}-${nanoid(6).toUpperCase()}`;
  }
}
