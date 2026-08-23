import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { nanoid } from 'nanoid';
import { BusinessException } from '~/@systems/exceptions';
import { NSApproval, NSAudit, NSMaterial, NSProduction } from '~/common/enums';
import {
  AuditEventRepo,
  InventoryLotRepo,
  MaterialAllocationEntity,
  MaterialAllocationRepo,
  MaterialRequestEntity,
  MaterialRequestLineEntity,
  MaterialRequestLineRepo,
  MaterialRequestRepo,
  OrderMaterialRepo,
  ProductionOrderRepo,
} from '~/domains/primary';
import {
  assertAllocateQty,
  assertCanCloseRequest,
  assertCanRequestQty,
  assertIssueQty,
  assertOrderCanCreateMaterialRequest,
  assertRequestTransition,
  assertReturnQty,
  shouldAutoCloseRequest,
} from './domain/material-prep';
import {
  AllocateMaterialRequestDto,
  CreateMaterialRequestFromOrderDto,
  IssueMaterialRequestDto,
  ReturnMaterialRequestDto,
} from './dto';
import { ApprovalRequestService } from '../approval/approval-request.service';

@Injectable()
export class MaterialRequestService {
  constructor(
    @InjectRepo(MaterialRequestRepo)
    private readonly materialRequestRepo: MaterialRequestRepo,
    @InjectRepo(MaterialRequestLineRepo)
    private readonly materialRequestLineRepo: MaterialRequestLineRepo,
    @InjectRepo(MaterialAllocationRepo)
    private readonly materialAllocationRepo: MaterialAllocationRepo,
    @InjectRepo(InventoryLotRepo)
    private readonly inventoryLotRepo: InventoryLotRepo,
    @InjectRepo(OrderMaterialRepo)
    private readonly orderMaterialRepo: OrderMaterialRepo,
    @InjectRepo(ProductionOrderRepo)
    private readonly productionOrderRepo: ProductionOrderRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
    private readonly approvalRequestService: ApprovalRequestService,
  ) {}

  @DefTransaction()
  async createFromOrder(
    orderId: string,
    dto: CreateMaterialRequestFromOrderDto,
  ): Promise<MaterialRequestEntity> {
    const order = await this.productionOrderRepo.findForUpdateById(orderId);
    if (!order) {
      throw new BusinessException(`Production order "${orderId}" not found`);
    }
    assertOrderCanCreateMaterialRequest(order.status);

    const materials = await this.orderMaterialRepo.findForUpdateByOrder(
      order.id!,
    );
    const ingMaterials = materials.filter(
      (m) => m.lineType === NSProduction.ELineType.ING,
    );
    if (ingMaterials.length === 0) {
      throw new BusinessException(
        'Production order has no ING materials to request',
      );
    }

    const openRequests = await this.materialRequestRepo.findOpenByOrder(
      order.id!,
    );
    const requestedByMaterial = new Map<string, number>();
    for (const request of openRequests) {
      for (const line of request.lines ?? []) {
        const prev = requestedByMaterial.get(line.orderMaterialId) ?? 0;
        requestedByMaterial.set(
          line.orderMaterialId,
          prev + Number(line.requestQty),
        );
      }
    }

    const linePayloads: Array<{
      orderMaterialId: string;
      itemId: string;
      itemCode: string;
      itemName: string;
      uom: string;
      requestQty: number;
    }> = [];

    for (const material of ingMaterials) {
      const alreadyRequested = requestedByMaterial.get(material.id!) ?? 0;
      const remaining =
        Number(material.planQty) - Number(alreadyRequested);
      if (remaining <= 1e-9) {
        continue;
      }
      assertCanRequestQty(material.planQty, alreadyRequested, remaining);
      linePayloads.push({
        orderMaterialId: material.id!,
        itemId: material.itemId,
        itemCode: material.itemCode,
        itemName: material.itemName,
        uom: material.uom,
        requestQty: remaining,
      });
    }

    if (linePayloads.length === 0) {
      throw new BusinessException(
        'No remaining ING plan qty available to request',
      );
    }

    const request = await this.materialRequestRepo.save({
      requestNo: this.generateRequestNo(),
      productionOrderId: order.id!,
      status: NSMaterial.EMaterialRequestStatus.DRAFT,
      note: dto.note ?? null,
    });

    const lines: MaterialRequestLineEntity[] = [];
    for (const payload of linePayloads) {
      const line = await this.materialRequestLineRepo.save({
        materialRequestId: request.id!,
        ...payload,
        allocatedQty: 0,
        issuedQty: 0,
        returnedQty: 0,
      });
      lines.push(line);
      await this.orderMaterialRepo.applyQtyDelta(payload.orderMaterialId, {
        requestedQty: payload.requestQty,
      });
    }

    await this.auditEventRepo.record({
      action: NSAudit.EAction.MATERIAL_REQUEST_CREATED,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
      metadata: {
        requestNo: request.requestNo,
        productionOrderId: order.id!,
        lineCount: lines.length,
      },
    });

    return this.findById(request.id!);
  }

  async findById(id: string): Promise<MaterialRequestEntity> {
    const request = await this.materialRequestRepo.findOne({
      where: { id },
      relations: ['lines', 'lines.allocations', 'allocations'],
    });
    if (!request) {
      throw new BusinessException(`Material request "${id}" not found`);
    }
    return request;
  }

  findByProductionOrder(
    productionOrderId: string,
  ): Promise<MaterialRequestEntity[]> {
    return this.materialRequestRepo.find({
      where: { productionOrderId },
      relations: ['lines'],
      order: { createdDate: 'DESC' },
    });
  }

  @DefTransaction()
  async submit(id: string): Promise<MaterialRequestEntity> {
    const request = await this.lockRequest(id);
    assertRequestTransition(
      request.status,
      NSMaterial.EMaterialRequestStatus.SUBMITTED,
    );
    request.status = NSMaterial.EMaterialRequestStatus.SUBMITTED;
    request.submittedAt = new Date();
    await this.materialRequestRepo.save(request);
    await this.auditEventRepo.record({
      action: NSAudit.EAction.MATERIAL_REQUEST_SUBMITTED,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
      metadata: { requestNo: request.requestNo },
    });
    await this.approvalRequestService.create({
      approvalType: NSApproval.EType.MATERIAL_REQUEST,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
      payload: { requestNo: request.requestNo },
    });
    return this.findById(request.id!);
  }

  @DefTransaction()
  async approve(id: string): Promise<MaterialRequestEntity> {
    const request = await this.lockRequest(id);
    const pending = await this.approvalRequestService.findPendingBySubject({
      approvalType: NSApproval.EType.MATERIAL_REQUEST,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
    });
    if (!pending) {
      throw new BusinessException(
        `Material request "${request.requestNo}" has no pending approval`,
      );
    }
    await this.approvalRequestService.approve(pending.id!);
    assertRequestTransition(
      request.status,
      NSMaterial.EMaterialRequestStatus.APPROVED,
    );
    request.status = NSMaterial.EMaterialRequestStatus.APPROVED;
    request.approvedAt = new Date();
    await this.materialRequestRepo.save(request);
    await this.auditEventRepo.record({
      action: NSAudit.EAction.MATERIAL_REQUEST_APPROVED,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
      metadata: { requestNo: request.requestNo },
    });
    return this.findById(request.id!);
  }

  @DefTransaction()
  async cancel(id: string): Promise<MaterialRequestEntity> {
    const request = await this.lockRequest(id);
    assertRequestTransition(
      request.status,
      NSMaterial.EMaterialRequestStatus.CANCELLED,
    );

    const lines = await this.materialRequestLineRepo.findForUpdateByRequest(
      request.id!,
    );
    const allocations =
      await this.materialAllocationRepo.findForUpdateByRequest(request.id!);

    for (const allocation of allocations) {
      if (
        allocation.status === NSMaterial.EMaterialAllocationStatus.RESERVED
      ) {
        await this.inventoryLotRepo.release(
          allocation.inventoryLotId,
          Number(allocation.qty),
        );
        allocation.status = NSMaterial.EMaterialAllocationStatus.CANCELLED;
        allocation.cancelledAt = new Date();
        await this.materialAllocationRepo.save(allocation);

        const line = lines.find(
          (l) => l.id === allocation.materialRequestLineId,
        );
        if (line) {
          line.allocatedQty =
            Number(line.allocatedQty) - Number(allocation.qty);
          await this.materialRequestLineRepo.save(line);
        }
        await this.orderMaterialRepo.applyQtyDelta(
          allocation.orderMaterialId,
          { allocatedQty: -Number(allocation.qty) },
        );
      }
    }

    for (const line of lines) {
      await this.orderMaterialRepo.applyQtyDelta(line.orderMaterialId, {
        requestedQty: -Number(line.requestQty),
      });
    }

    request.status = NSMaterial.EMaterialRequestStatus.CANCELLED;
    request.cancelledAt = new Date();
    await this.materialRequestRepo.save(request);

    await this.auditEventRepo.record({
      action: NSAudit.EAction.MATERIAL_REQUEST_CANCELLED,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
      metadata: { requestNo: request.requestNo },
    });
    return this.findById(request.id!);
  }

  @DefTransaction()
  async allocate(
    id: string,
    dto: AllocateMaterialRequestDto,
  ): Promise<MaterialRequestEntity> {
    const request = await this.lockRequest(id);
    if (request.status !== NSMaterial.EMaterialRequestStatus.APPROVED) {
      throw new BusinessException(
        `Allocate requires APPROVED status (current: ${request.status})`,
      );
    }

    const lines = await this.materialRequestLineRepo.findForUpdateByRequest(
      request.id!,
    );
    const lineById = new Map(lines.map((line) => [line.id!, line]));
    const created: MaterialAllocationEntity[] = [];

    for (const entry of dto.lines) {
      const line = lineById.get(entry.requestLineId);
      if (!line) {
        throw new BusinessException(
          `Request line "${entry.requestLineId}" not found on this request`,
        );
      }
      assertAllocateQty(
        Number(line.requestQty),
        Number(line.allocatedQty),
        entry.qty,
      );

      const lot = await this.inventoryLotRepo.findForUpdateById(
        entry.inventoryLotId,
      );
      if (!lot) {
        throw new BusinessException(
          `Inventory lot "${entry.inventoryLotId}" not found`,
        );
      }
      if (lot.itemId !== line.itemId) {
        throw new BusinessException(
          `Lot item "${lot.itemCode}" does not match line item "${line.itemCode}"`,
        );
      }
      if (lot.uom !== line.uom) {
        throw new BusinessException(
          `Lot UoM "${lot.uom}" does not match line UoM "${line.uom}"`,
        );
      }

      await this.inventoryLotRepo.reserve(lot.id!, entry.qty);

      const allocation = await this.materialAllocationRepo.save({
        materialRequestId: request.id!,
        materialRequestLineId: line.id!,
        orderMaterialId: line.orderMaterialId,
        inventoryLotId: lot.id!,
        lotNumber: lot.lotNumber,
        qty: entry.qty,
        returnedQty: 0,
        uom: line.uom,
        status: NSMaterial.EMaterialAllocationStatus.RESERVED,
      });
      created.push(allocation);

      line.allocatedQty = Number(line.allocatedQty) + Number(entry.qty);
      await this.materialRequestLineRepo.save(line);
      await this.orderMaterialRepo.applyQtyDelta(line.orderMaterialId, {
        allocatedQty: entry.qty,
      });
    }

    await this.auditEventRepo.record({
      action: NSAudit.EAction.MATERIAL_ALLOCATED,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
      metadata: {
        requestNo: request.requestNo,
        allocationIds: created.map((a) => a.id),
        lineCount: dto.lines.length,
      },
    });

    return this.findById(request.id!);
  }

  @DefTransaction()
  async issue(
    id: string,
    dto: IssueMaterialRequestDto,
  ): Promise<MaterialRequestEntity> {
    const request = await this.lockRequest(id);
    if (request.status !== NSMaterial.EMaterialRequestStatus.APPROVED) {
      throw new BusinessException(
        `Issue requires APPROVED status (current: ${request.status})`,
      );
    }

    const lines = await this.materialRequestLineRepo.findForUpdateByRequest(
      request.id!,
    );
    const allAllocations =
      await this.materialAllocationRepo.findForUpdateByRequest(request.id!);

    let targets: MaterialAllocationEntity[];
    if (dto.allocationIds?.length) {
      const idSet = new Set(dto.allocationIds);
      targets = allAllocations.filter((a) => idSet.has(a.id!));
      if (targets.length !== dto.allocationIds.length) {
        throw new BusinessException(
          'One or more allocationIds are invalid for this request',
        );
      }
    } else {
      targets = allAllocations.filter(
        (a) =>
          a.status === NSMaterial.EMaterialAllocationStatus.RESERVED,
      );
    }

    if (targets.length === 0) {
      throw new BusinessException('No RESERVED allocations to issue');
    }

    const issuedIds: string[] = [];
    for (const allocation of targets) {
      if (
        allocation.status !== NSMaterial.EMaterialAllocationStatus.RESERVED
      ) {
        throw new BusinessException(
          `Allocation "${allocation.id}" is not RESERVED`,
        );
      }

      const line = lines.find(
        (l) => l.id === allocation.materialRequestLineId,
      );
      if (!line) {
        throw new BusinessException(
          `Request line for allocation "${allocation.id}" not found`,
        );
      }

      const issueQty = Number(allocation.qty);
      assertIssueQty(
        Number(line.allocatedQty),
        Number(line.issuedQty),
        issueQty,
      );

      await this.inventoryLotRepo.issueFromReserve(
        allocation.inventoryLotId,
        issueQty,
      );

      allocation.status = NSMaterial.EMaterialAllocationStatus.ISSUED;
      allocation.issuedAt = new Date();
      await this.materialAllocationRepo.save(allocation);

      line.issuedQty = Number(line.issuedQty) + issueQty;
      await this.materialRequestLineRepo.save(line);
      await this.orderMaterialRepo.applyQtyDelta(line.orderMaterialId, {
        issuedQty: issueQty,
      });
      issuedIds.push(allocation.id!);
    }

    await this.auditEventRepo.record({
      action: NSAudit.EAction.MATERIAL_ISSUED,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
      metadata: {
        requestNo: request.requestNo,
        allocationIds: issuedIds,
      },
    });

    const refreshedLines =
      await this.materialRequestLineRepo.findForUpdateByRequest(request.id!);
    if (shouldAutoCloseRequest(refreshedLines)) {
      request.status = NSMaterial.EMaterialRequestStatus.CLOSED;
      request.closedAt = new Date();
      await this.materialRequestRepo.save(request);
      await this.auditEventRepo.record({
        action: NSAudit.EAction.MATERIAL_REQUEST_CLOSED,
        subjectType: 'MATERIAL_REQUEST',
        subjectId: request.id!,
        metadata: {
          requestNo: request.requestNo,
          autoClosed: true,
        },
      });
    }

    return this.findById(request.id!);
  }

  @DefTransaction()
  async returnQty(
    id: string,
    dto: ReturnMaterialRequestDto,
  ): Promise<MaterialRequestEntity> {
    const request = await this.lockRequest(id);
    if (
      request.status !== NSMaterial.EMaterialRequestStatus.APPROVED &&
      request.status !== NSMaterial.EMaterialRequestStatus.CLOSED
    ) {
      throw new BusinessException(
        `Return requires APPROVED or CLOSED status (current: ${request.status})`,
      );
    }

    const allocation = await this.materialAllocationRepo.findForUpdateById(
      dto.allocationId,
    );
    if (!allocation || allocation.materialRequestId !== request.id) {
      throw new BusinessException(
        `Allocation "${dto.allocationId}" not found on this request`,
      );
    }
    if (allocation.status !== NSMaterial.EMaterialAllocationStatus.ISSUED) {
      throw new BusinessException(
        `Allocation "${allocation.id}" is not ISSUED`,
      );
    }

    const line = await this.materialRequestLineRepo.findForUpdateById(
      allocation.materialRequestLineId,
    );
    if (!line) {
      throw new BusinessException(
        `Request line "${allocation.materialRequestLineId}" not found`,
      );
    }

    const orderMaterial = await this.orderMaterialRepo.findForUpdateById(
      allocation.orderMaterialId,
    );
    if (!orderMaterial) {
      throw new BusinessException(
        `Order material "${allocation.orderMaterialId}" not found`,
      );
    }

    // Allocation-level returnable check (no consume gate here)
    assertReturnQty(
      Number(allocation.qty),
      Number(allocation.returnedQty),
      dto.qty,
    );

    // Order-material rollup must keep net issued >= consumed
    assertReturnQty(
      Number(orderMaterial.issuedQty),
      Number(orderMaterial.returnedQty),
      dto.qty,
      Number(orderMaterial.actualQty),
    );

    await this.inventoryLotRepo.returnToOnHand(
      allocation.inventoryLotId,
      dto.qty,
    );

    allocation.returnedQty = Number(allocation.returnedQty) + Number(dto.qty);
    await this.materialAllocationRepo.save(allocation);

    line.returnedQty = Number(line.returnedQty) + Number(dto.qty);
    await this.materialRequestLineRepo.save(line);

    await this.orderMaterialRepo.applyQtyDelta(orderMaterial.id!, {
      returnedQty: dto.qty,
    });

    await this.auditEventRepo.record({
      action: NSAudit.EAction.MATERIAL_RETURNED,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
      metadata: {
        requestNo: request.requestNo,
        allocationId: allocation.id!,
        qty: dto.qty,
      },
    });

    return this.findById(request.id!);
  }

  @DefTransaction()
  async close(id: string): Promise<MaterialRequestEntity> {
    const request = await this.lockRequest(id);
    const allocations =
      await this.materialAllocationRepo.findForUpdateByRequest(request.id!);
    const hasReserved = allocations.some(
      (a) =>
        a.status === NSMaterial.EMaterialAllocationStatus.RESERVED,
    );
    assertCanCloseRequest(request.status, hasReserved);

    request.status = NSMaterial.EMaterialRequestStatus.CLOSED;
    request.closedAt = new Date();
    await this.materialRequestRepo.save(request);

    await this.auditEventRepo.record({
      action: NSAudit.EAction.MATERIAL_REQUEST_CLOSED,
      subjectType: 'MATERIAL_REQUEST',
      subjectId: request.id!,
      metadata: {
        requestNo: request.requestNo,
        autoClosed: false,
      },
    });

    return this.findById(request.id!);
  }

  private async lockRequest(id: string): Promise<MaterialRequestEntity> {
    const request = await this.materialRequestRepo.findForUpdateById(id);
    if (!request) {
      throw new BusinessException(`Material request "${id}" not found`);
    }
    return request;
  }

  private generateRequestNo(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `MR-${date}-${nanoid(8).toUpperCase()}`;
  }
}
