import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { In } from 'typeorm';
import { BusinessException } from '~/@systems/exceptions';
import { NSItem, NSRecipe } from '~/common/enums';
import {
  ItemRepo,
  RecipeHeaderRepo,
  RecipeLineRepo,
  RecipeOperationMaterialRepo,
  RecipeOperationRepo,
  RecipeOperationResourceRepo,
  RecipeOutputRepo,
  RecipeRepo,
  ResourceRepo,
  WorkCenterRepo,
} from '~/domains/primary';
import { validateEffectiveDates } from '~/modules/client/catalog/recipe-lifecycle.helper';
import {
  assertExactlyOnePrimary,
  CanonicalRouting,
  canonicalizeRouting,
  computeRecipeContentHash,
  mapLegacyRecipeRouting,
  validateRoutingStructure,
} from '~/modules/client/catalog/recipe-routing.helper';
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
    @InjectRepo(RecipeHeaderRepo)
    private readonly recipeHeaderRepo: RecipeHeaderRepo,
    @InjectRepo(RecipeOperationRepo)
    private readonly operationRepo: RecipeOperationRepo,
    @InjectRepo(RecipeOperationMaterialRepo)
    private readonly materialRepo: RecipeOperationMaterialRepo,
    @InjectRepo(RecipeOperationResourceRepo)
    private readonly operationResourceRepo: RecipeOperationResourceRepo,
    @InjectRepo(RecipeOutputRepo)
    private readonly outputRepo: RecipeOutputRepo,
    @InjectRepo(ResourceRepo) private readonly resourceRepo: ResourceRepo,
    @InjectRepo(WorkCenterRepo)
    private readonly workCenterRepo: WorkCenterRepo,
  ) {}

  @DefTransaction()
  async pushRecipe(dto: ErpPushRecipeDto): Promise<ErpPushRecipeResponseDto> {
    if (dto.status && dto.status !== NSRecipe.EStatus.DRAFT) {
      throw new BusinessException(
        'ERP ingestion can only create DRAFT recipes',
      );
    }
    try {
      validateEffectiveDates(dto.effectiveFrom, dto.effectiveTo);
    } catch (error) {
      throw new BusinessException((error as Error).message);
    }
    const code = dto.code.trim().toUpperCase();

    const existing = await this.recipeRepo.findOne({
      where: { code, versionNo: dto.version },
    });
    if (existing) {
      throw new BusinessException(
        `Recipe "${code}" version ${dto.version} already exists`,
      );
    }

    const hasLegacy =
      Boolean(dto.lines?.length) &&
      Boolean(dto.outputItemCode && dto.outputQty && dto.outputUom);
    const hasOperations = Boolean(dto.operations?.length);
    if (!hasLegacy && !hasOperations) {
      throw new BusinessException(
        'Payload must contain valid legacy lines/output or operations',
      );
    }

    const operationOutputs = (dto.operations ?? []).flatMap(
      (operation) => operation.outputs ?? [],
    );
    const itemCodes = [
      ...new Set(
        (hasOperations
          ? [
              ...(dto.operations ?? []).flatMap((operation) =>
                (operation.materials ?? []).map(
                  (material) => material.componentItemCode,
                ),
              ),
              ...operationOutputs.map((output) => output.itemCode),
              ...(!operationOutputs.length && dto.outputItemCode
                ? [dto.outputItemCode]
                : []),
            ]
          : [
              ...(dto.lines ?? []).map((line) => line.componentItemCode),
              ...(dto.outputItemCode ? [dto.outputItemCode] : []),
            ]
        ).map((itemCode) => itemCode.trim().toUpperCase()),
      ),
    ];
    const items = await this.itemRepo.find({
      where: { code: In(itemCodes) },
    });
    const itemByCode = new Map(
      items.map((item) => [item.code.trim().toUpperCase(), item]),
    );
    for (const itemCode of itemCodes) {
      if (!itemByCode.get(itemCode)) {
        throw new BusinessException(`Item "${itemCode}" not found`);
      }
    }

    const routing = hasOperations
      ? await this.mapFullRouting(dto, itemByCode)
      : mapLegacyRecipeRouting({
          outputItemId: itemByCode.get(
            dto.outputItemCode!.trim().toUpperCase(),
          )!.id!,
          outputQty: dto.outputQty!,
          outputUom: dto.outputUom!,
          lines: dto.lines!.map((line) => ({
            lineNo: line.lineNo,
            itemId: itemByCode.get(
              line.componentItemCode.trim().toUpperCase(),
            )!.id!,
            qty: line.qty,
            uom: line.uom,
            scrapPercent: line.scrapPercent,
          })),
        });
    this.validateRouting(routing, itemByCode);
    const primary = routing.outputs.find(
      (output) => output.type === NSRecipe.EOutputType.PRIMARY,
    )!;
    const outputItem = items.find((item) => item.id === primary.itemId)!;

    let header = await this.recipeHeaderRepo.findOne({ where: { code } });
    if (!header) {
      header = await this.recipeHeaderRepo.save({
        code,
        name: dto.name.trim(),
        isActive: true,
      });
    }
    const recipe = await this.recipeRepo.save({
      recipeHeaderId: header.id!,
      code,
      name: dto.name.trim(),
      versionNo: dto.version,
      contentHash: computeRecipeContentHash(routing),
      status: NSRecipe.EStatus.DRAFT,
      outputItemId: outputItem.id!,
      outputQty: primary.qty,
      outputUom: primary.uom,
      effectiveFrom: dto.effectiveFrom
        ? new Date(dto.effectiveFrom)
        : null,
      effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
    });

    await this.persistRouting(recipe.id!, routing);

    return {
      id: recipe.id!,
      code: recipe.code,
      version: recipe.versionNo,
      action: 'CREATED',
    };
  }

  private async mapFullRouting(
    dto: ErpPushRecipeDto,
    itemByCode: Map<string, { id?: string }>,
  ): Promise<CanonicalRouting> {
    const resourceCodes = [
      ...new Set(
        dto.operations!.flatMap((operation) =>
          (operation.resources ?? []).map((resource) =>
            resource.resourceCode.trim().toUpperCase(),
          ),
        ),
      ),
    ];
    const resources = resourceCodes.length
      ? await this.resourceRepo.find({
          where: { code: In(resourceCodes), isActive: true },
          relations: ['workCenter'],
        })
      : [];
    const resourceByCode = new Map(
      resources.map((resource) => [
        resource.code.trim().toUpperCase(),
        resource,
      ]),
    );
    if (
      resources.length !== resourceCodes.length ||
      resources.some(
        (resource) =>
          resource.workCenterId && !resource.workCenter?.isActive,
      )
    ) {
      throw new BusinessException(
        'Every operation resource and its assigned work center must be active',
      );
    }
    for (const operation of dto.operations!) {
      for (const requirement of operation.resources ?? []) {
        const resource = resourceByCode.get(
          requirement.resourceCode.trim().toUpperCase(),
        )!;
        if (
          resource.workCenterId &&
          resource.workCenterId !== (operation.workCenterId ?? null)
        ) {
          throw new BusinessException(
            `Resource "${resource.code}" is not compatible with operation "${operation.operationCode}" work center`,
          );
        }
      }
    }
    const workCenterIds = [
      ...new Set(
        dto.operations!
          .map((operation) => operation.workCenterId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    if (workCenterIds.length) {
      const workCenters = await this.workCenterRepo.find({
        where: { id: In(workCenterIds), isActive: true },
      });
      if (workCenters.length !== workCenterIds.length) {
        throw new BusinessException(
          'Every operation work center must exist and be active',
        );
      }
    }
    const nestedOutputs = dto.operations!.flatMap((operation) =>
      (operation.outputs ?? []).map((output) => ({
        lineNo: output.lineNo,
        itemId: itemByCode.get(output.itemCode.trim().toUpperCase())!.id!,
        type: output.type,
        qty: output.qty,
        uom: output.uom,
        operationCode: operation.operationCode,
      })),
    );
    const fallbackOutputs =
      !nestedOutputs.length &&
      dto.outputItemCode &&
      dto.outputQty &&
      dto.outputUom
        ? [
            {
              lineNo: 10,
              itemId: itemByCode.get(
                dto.outputItemCode.trim().toUpperCase(),
              )!.id!,
              type: NSRecipe.EOutputType.PRIMARY,
              qty: dto.outputQty,
              uom: dto.outputUom,
              operationCode:
                dto.operations![dto.operations!.length - 1].operationCode,
            },
          ]
        : nestedOutputs;
    return canonicalizeRouting({
      operations: dto.operations!.map((operation) => ({
        sequenceNo: operation.sequenceNo,
        operationCode: operation.operationCode,
        name: operation.name,
        workCenterId: operation.workCenterId ?? null,
        standardSetupMinutes: operation.standardSetupMinutes ?? 0,
        standardRunMinutes: operation.standardRunMinutes ?? 0,
        materials: (operation.materials ?? []).map((material) => ({
          lineNo: material.lineNo,
          itemId: itemByCode.get(
            material.componentItemCode.trim().toUpperCase(),
          )!.id!,
          lineType: NSRecipe.EMaterialLineType.ING,
          qty: material.qty,
          uom: material.uom,
          scrapPercent: material.scrapPercent ?? 0,
        })),
        resources: (operation.resources ?? []).map((resource) => ({
          lineNo: resource.lineNo,
          resourceId: resourceByCode.get(
            resource.resourceCode.trim().toUpperCase(),
          )!.id!,
          requiredQty: resource.requiredQty,
          uom: resource.uom,
          setupMinutes: resource.setupMinutes ?? 0,
          runMinutes: resource.runMinutes ?? 0,
        })),
      })),
      outputs: fallbackOutputs,
    });
  }

  private validateRouting(
    routing: CanonicalRouting,
    itemByCode: Map<string, { id?: string; type?: NSItem.EType; status?: NSItem.EStatus; code?: string }>,
  ): void {
    try {
      validateRoutingStructure(routing);
      assertExactlyOnePrimary(routing.outputs);
    } catch (error) {
      throw new BusinessException((error as Error).message);
    }
    const itemById = new Map(
      [...itemByCode.values()].map((item) => [item.id!, item]),
    );
    for (const material of routing.operations.flatMap(
      (operation) => operation.materials,
    )) {
      const item = itemById.get(material.itemId);
      if (
        !item ||
        item.status !== NSItem.EStatus.ACTIVE ||
        ![
          NSItem.EType.RAW,
          NSItem.EType.SEMI,
          NSItem.EType.CONSUMABLE,
        ].includes(item.type!)
      ) {
        throw new BusinessException(
          `Material item "${item?.code ?? material.itemId}" must be active RAW, SEMI, or CONSUMABLE`,
        );
      }
    }
    for (const output of routing.outputs) {
      const item = itemById.get(output.itemId);
      if (
        !item ||
        item.status !== NSItem.EStatus.ACTIVE ||
        ![NSItem.EType.FG, NSItem.EType.SEMI].includes(item.type!)
      ) {
        throw new BusinessException(
          `Output item "${item?.code ?? output.itemId}" must be active FG or SEMI`,
        );
      }
    }
  }

  private async persistRouting(
    recipeId: string,
    routing: CanonicalRouting,
  ): Promise<void> {
    const operationIdByCode = new Map<string, string>();
    let compatibilityLineNo = 10;
    for (const operation of routing.operations) {
      const saved = await this.operationRepo.save({
        recipeId,
        sequenceNo: operation.sequenceNo,
        operationCode: operation.operationCode,
        name: operation.name,
        workCenterId: operation.workCenterId,
        standardSetupMinutes: operation.standardSetupMinutes,
        standardRunMinutes: operation.standardRunMinutes,
      });
      operationIdByCode.set(operation.operationCode, saved.id!);
      if (operation.materials.length) {
        await this.materialRepo.saves(
          operation.materials.map((material) => ({
            recipeOperationId: saved.id!,
            ...material,
          })),
        );
        await this.recipeLineRepo.saves(
          operation.materials.map((material) => {
            const line = {
              recipeId,
              lineNo: compatibilityLineNo,
              componentItemId: material.itemId,
              qty: material.qty,
              uom: material.uom,
              scrapPercent: material.scrapPercent,
            };
            compatibilityLineNo += 10;
            return line;
          }),
        );
      }
      if (operation.resources.length) {
        await this.operationResourceRepo.saves(
          operation.resources.map((resource) => ({
            recipeOperationId: saved.id!,
            ...resource,
          })),
        );
      }
    }
    await this.outputRepo.saves(
      routing.outputs.map((output) => ({
        recipeId,
        recipeOperationId: output.operationCode
          ? operationIdByCode.get(output.operationCode)
          : null,
        lineNo: output.lineNo,
        itemId: output.itemId,
        type: output.type,
        qty: output.qty,
        uom: output.uom,
      })),
    );
  }
}
