import { Injectable, Logger } from '@nestjs/common';
import {
  MockScadaReceiveOrderDto,
  MockScadaReceiveOrderResponseDto,
  MockScadaReceivedOrderDto,
} from './dto/mock-scada.dto';

interface StoredOrder {
  payload: MockScadaReceiveOrderDto;
  receivedAt: string;
}

@Injectable()
export class MockScadaService {
  private readonly logger = new Logger(MockScadaService.name);
  /** In-memory shop-floor inbox — reset on process restart */
  private readonly receivedOrders = new Map<string, StoredOrder>();

  receiveOrder(
    dto: MockScadaReceiveOrderDto,
  ): MockScadaReceiveOrderResponseDto {
    const duplicate = this.receivedOrders.has(dto.orderId);
    const receivedAt = new Date().toISOString();

    this.receivedOrders.set(dto.orderId, {
      payload: dto,
      receivedAt,
    });

    this.logger.log(
      `[MOCK SCADA] received orderNo=${dto.orderNo} orderId=${dto.orderId} line=${dto.lineCode ?? '-'} batches=${dto.batchCount} duplicate=${duplicate}`,
    );

    return {
      accepted: true,
      receivedAt,
      orderId: dto.orderId,
      orderNo: dto.orderNo,
      duplicate,
    };
  }

  listReceived(): MockScadaReceivedOrderDto[] {
    return [...this.receivedOrders.values()]
      .map(({ payload, receivedAt }) => ({
        orderId: payload.orderId,
        orderNo: payload.orderNo,
        recipeHeaderId: payload.recipeHeaderId,
        recipeVersionId: payload.recipeVersionId,
        recipeContentHash: payload.recipeContentHash,
        lineCode: payload.lineCode ?? null,
        siteCode: payload.siteCode ?? null,
        factoryCode: payload.factoryCode ?? null,
        workCenterCode: payload.workCenterCode ?? null,
        shiftCode: payload.shiftCode ?? null,
        plannedQty: payload.plannedQty,
        uom: payload.uom,
        batchCount: payload.batchCount,
        batchNumbers: payload.batchNumbers,
        batches: payload.batches,
        operations: payload.operations,
        releasedAt: payload.releasedAt,
        receivedAt,
      }))
      .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  }

  clear(): { cleared: number } {
    const cleared = this.receivedOrders.size;
    this.receivedOrders.clear();
    return { cleared };
  }
}
