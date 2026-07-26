import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { In } from 'typeorm';
import { BusinessException } from '~/@systems/exceptions';
import { NSItem, NSRecipe } from '~/common/enums';
import { ItemRepo, RecipeLineRepo, RecipeRepo } from '~/domains/primary';
import {
  ErpPushRecipeDto,
  ErpPushRecipeResponseDto,
} from './dto/erp-recipe.dto';

@Injectable()
export class ErpRecipeService {
  constructor(
    @InjectRepo(ItemRepo) private readonly itemRepo: ItemRepo,
    @InjectRepo(RecipeRepo) private readonly recipeRepo: RecipeRepo,
    @InjectRepo(RecipeLineRepo)
    private readonly recipeLineRepo: RecipeLineRepo,
  ) {}

  @DefTransaction()
  async pushRecipe(dto: ErpPushRecipeDto): Promise<ErpPushRecipeResponseDto> {
    this.validateQuantities(dto);

    const existing = await this.recipeRepo.findOne({
      where: { code: dto.code, version: dto.version },
    });
    if (existing) {
      throw new BusinessException(
        `Recipe "${dto.code}" version ${dto.version} already exists`,
      );
    }

    const outputItem = await this.itemRepo.findOne({
      where: { code: dto.outputItemCode },
    });
    if (!outputItem) {
      throw new BusinessException(
        `Output item "${dto.outputItemCode}" not found`,
      );
    }

    const componentCodes = [
      ...new Set(dto.lines.map((line) => line.componentItemCode)),
    ];
    const componentItems = await this.itemRepo.find({
      where: { code: In(componentCodes) },
    });
    const componentByCode = new Map(
      componentItems.map((item) => [item.code, item]),
    );

    for (const code of componentCodes) {
      const item = componentByCode.get(code);
      if (!item) {
        throw new BusinessException(`Component item "${code}" not found`);
      }
      if (item.type !== NSItem.EType.RAW) {
        throw new BusinessException(
          `Component item "${code}" must be RAW (NVL)`,
        );
      }
    }

    const recipe = await this.recipeRepo.save({
      code: dto.code,
      name: dto.name,
      version: dto.version,
      status: dto.status ?? NSRecipe.EStatus.DRAFT,
      outputItemId: outputItem.id!,
      outputQty: dto.outputQty,
      outputUom: dto.outputUom,
    });

    await this.recipeLineRepo.saves(
      dto.lines.map((line) => ({
        recipeId: recipe.id!,
        lineNo: line.lineNo,
        componentItemId: componentByCode.get(line.componentItemCode)!.id!,
        qty: line.qty,
        uom: line.uom,
        scrapPercent: line.scrapPercent ?? 0,
      })),
    );

    return {
      id: recipe.id!,
      code: recipe.code,
      version: recipe.version,
      action: 'CREATED',
    };
  }

  private validateQuantities(dto: ErpPushRecipeDto): void {
    if (dto.outputQty <= 0) {
      throw new BusinessException('outputQty must be > 0');
    }
    for (const line of dto.lines) {
      if (line.qty <= 0) {
        throw new BusinessException(
          `Line ${line.lineNo}: qty must be > 0`,
        );
      }
    }
  }
}
