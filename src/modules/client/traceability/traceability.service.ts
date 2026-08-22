import { Injectable } from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import {
  BatchMaterialLotEntity,
  BatchMaterialLotRepo,
  BatchRepo,
  FinishedGoodLotEntity,
  FinishedGoodLotRepo,
  LotGenealogyRepo,
} from '~/domains/primary';
import {
  BatchLotsResponseDto,
  TraceBackwardResponseDto,
  TraceFinishedGoodLotDto,
  TraceForwardResponseDto,
  TraceInputLotDto,
} from './dto';

@Injectable()
export class TraceabilityService {
  constructor(
    @InjectRepo(LotGenealogyRepo)
    private readonly lotGenealogyRepo: LotGenealogyRepo,
    @InjectRepo(FinishedGoodLotRepo)
    private readonly finishedGoodLotRepo: FinishedGoodLotRepo,
    @InjectRepo(BatchMaterialLotRepo)
    private readonly batchMaterialLotRepo: BatchMaterialLotRepo,
    @InjectRepo(BatchRepo)
    private readonly batchRepo: BatchRepo,
  ) {}

  async traceBackward(lotNumber: string): Promise<TraceBackwardResponseDto> {
    const normalized = this.normalizeLotNumber(lotNumber);
    const finishedGoodLots =
      await this.finishedGoodLotRepo.findByLotNumber(normalized);

    const inputByKey = new Map<string, TraceInputLotDto>();
    for (const fg of finishedGoodLots) {
      const edges = await this.lotGenealogyRepo.findByFinishedGoodLotId(
        fg.id!,
      );
      for (const edge of edges) {
        const key = `${edge.batchMaterialLotId}`;
        if (!inputByKey.has(key)) {
          inputByKey.set(key, {
            batchMaterialLotId: edge.batchMaterialLotId,
            lotNumber: edge.inputLotNumber,
            itemId: edge.inputItemId,
            itemCode: edge.inputItemCode,
            qty: Number(edge.qty),
            uom: edge.uom,
          });
        }
      }
    }

    // If this lot was also used as an input, surface those usages' FG outputs.
    if (finishedGoodLots.length === 0) {
      const forward = await this.traceForward(normalized);
      return {
        lotNumber: normalized,
        finishedGoodLots: forward.finishedGoodLots,
        inputLots: forward.inputUsages,
      };
    }

    return {
      lotNumber: normalized,
      finishedGoodLots: finishedGoodLots.map((fg) => this.toFgDto(fg)),
      inputLots: [...inputByKey.values()],
    };
  }

  async traceForward(lotNumber: string): Promise<TraceForwardResponseDto> {
    const normalized = this.normalizeLotNumber(lotNumber);
    const inputUsages =
      await this.batchMaterialLotRepo.findByLotNumber(normalized);
    const edges =
      await this.lotGenealogyRepo.findByInputLotNumber(normalized);

    const fgIds = [...new Set(edges.map((e) => e.finishedGoodLotId))];
    const finishedGoodLots: FinishedGoodLotEntity[] = [];
    for (const id of fgIds) {
      const fg = await this.finishedGoodLotRepo.findOne({ where: { id } });
      if (fg) {
        finishedGoodLots.push(fg);
      }
    }

    return {
      lotNumber: normalized,
      inputUsages: inputUsages.map((lot) => this.toInputDto(lot)),
      finishedGoodLots: finishedGoodLots.map((fg) => this.toFgDto(fg)),
    };
  }

  async getBatchLots(batchId: string): Promise<BatchLotsResponseDto> {
    const batch = await this.batchRepo.findOne({ where: { id: batchId } });
    if (!batch) {
      throw new BusinessException(`Batch "${batchId}" not found`);
    }

    const inputLots = await this.batchMaterialLotRepo.findByBatchId(batchId);
    const finishedGoodLot =
      await this.finishedGoodLotRepo.findByBatchId(batchId);

    return {
      batchId,
      inputLots: inputLots.map((lot) => this.toInputDto(lot)),
      finishedGoodLot: finishedGoodLot
        ? this.toFgDto(finishedGoodLot)
        : null,
    };
  }

  private normalizeLotNumber(lotNumber: string): string {
    const normalized = lotNumber?.trim();
    if (!normalized) {
      throw new BusinessException('lotNumber is required');
    }
    return normalized.toUpperCase();
  }

  private toFgDto(fg: FinishedGoodLotEntity): TraceFinishedGoodLotDto {
    return {
      finishedGoodLotId: fg.id!,
      lotNumber: fg.lotNumber,
      itemId: fg.itemId,
      itemCode: fg.itemCode,
      qty: Number(fg.qty),
      uom: fg.uom,
      batchId: fg.batchId,
      productionOrderId: fg.productionOrderId,
      producedAt: fg.producedAt,
    };
  }

  private toInputDto(lot: BatchMaterialLotEntity): TraceInputLotDto {
    return {
      batchMaterialLotId: lot.id!,
      lotNumber: lot.lotNumber,
      itemId: lot.itemId,
      itemCode: lot.itemCode,
      qty: Number(lot.qty),
      uom: lot.uom,
      inventoryLotId: lot.inventoryLotId ?? null,
    };
  }
}
