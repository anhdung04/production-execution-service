import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { nanoid } from 'nanoid';
import { BusinessException } from '~/@systems/exceptions';
import { NSProduction } from '~/common/enums';
import {
  ItemRepo,
  ProductionOrderRepo,
  RecipeRepo,
} from '~/domains/primary';
import {
  CreateProductionOrderDto,
  CreateProductionOrderResponseDto,
} from './dto/create-production-order.dto';

@Injectable()
export class ProductionOrderService {
  constructor(
    @InjectRepo(ProductionOrderRepo)
    private readonly productionOrderRepo: ProductionOrderRepo,
    @InjectRepo(ItemRepo) private readonly itemRepo: ItemRepo,
    @InjectRepo(RecipeRepo) private readonly recipeRepo: RecipeRepo,
  ) {}

  @DefTransaction()
  async create(
    dto: CreateProductionOrderDto,
  ): Promise<CreateProductionOrderResponseDto> {
    if (dto.plannedQty <= 0) {
      throw new BusinessException('plannedQty must be > 0');
    }

    const item = await this.itemRepo.findOne({
      where: { code: dto.itemCode },
    });
    if (!item) {
      throw new BusinessException(`Item "${dto.itemCode}" not found`);
    }

    const recipe = await this.recipeRepo.findOne({
      where: { code: dto.recipeCode, version: dto.recipeVersion },
      relations: ['outputItem'],
    });
    if (!recipe) {
      throw new BusinessException(
        `Recipe "${dto.recipeCode}" version ${dto.recipeVersion} not found`,
      );
    }

    const outputMatches =
      recipe.outputItemId === item.id ||
      recipe.outputItem?.code === dto.itemCode;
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
      recipeCode: recipe.code,
      recipeVersion: recipe.version,
      plannedQty: dto.plannedQty,
      uom: dto.uom,
      finishedLotNumber,
      lineCode: dto.lineCode,
      plannedStartAt: dto.plannedStartAt
        ? new Date(dto.plannedStartAt)
        : null,
      plannedEndAt: dto.plannedEndAt ? new Date(dto.plannedEndAt) : null,
      isFrozen: false,
      scadaDispatchStatus: NSProduction.EDispatchStatus.PENDING,
    });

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
      lineCode: order.lineCode!,
      finishedLotNumber: order.finishedLotNumber,
      plannedStartAt: order.plannedStartAt ?? null,
      plannedEndAt: order.plannedEndAt ?? null,
      materials: [],
      batches: [],
    };
  }

  private generateOrderNo(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `PO-${date}-${nanoid(8).toUpperCase()}`;
  }

  private generateFinishedLotNumber(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `LOT-${date}-${nanoid(6).toUpperCase()}`;
  }
}
