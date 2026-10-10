import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { In } from 'typeorm';
import { BusinessException } from '~/@systems/exceptions';
import { NSAudit, NSItem, NSRecipe } from '~/common/enums';
import {
  AuditEventRepo,
  ItemRepo,
  RecipeEntity,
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
import { getAuthenticatedActor } from '~/modules/@share/auth/auth-context';
import { CloneRecipeDto, ReplaceRecipeRoutingDto } from './recipe.dto';
import {
  assertRecipeTransition,
  validateEffectiveDates,
} from './recipe-lifecycle.helper';
import {
  assertExactlyOnePrimary,
  CanonicalRouting,
  canonicalizeRouting,
  computeRecipeContentHash,
  validateRoutingStructure,
} from './recipe-routing.helper';

@Injectable()
export class RecipeService {
  constructor(
    @InjectRepo(RecipeRepo) private readonly recipeRepo: RecipeRepo,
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
    @InjectRepo(RecipeLineRepo) private readonly recipeLineRepo: RecipeLineRepo,
    @InjectRepo(ItemRepo) private readonly itemRepo: ItemRepo,
    @InjectRepo(ResourceRepo) private readonly resourceRepo: ResourceRepo,
    @InjectRepo(WorkCenterRepo)
    private readonly workCenterRepo: WorkCenterRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
  ) {}

  async findAll(): Promise<RecipeEntity[]> {
    return this.recipeRepo.find({
      relations: ['outputItem', 'header'],
      order: { code: 'ASC', versionNo: 'DESC' },
    });
  }

  async findById(id: string): Promise<RecipeEntity> {
    const recipe = await this.recipeRepo.findOne({
      where: { id },
      relations: [
        'outputItem',
        'header',
        'lines',
        'lines.componentItem',
        'operations',
        'operations.workCenter',
        'operations.materials',
        'operations.materials.item',
        'operations.resources',
        'operations.resources.resource',
        'outputs',
        'outputs.item',
        'outputs.recipeOperation',
      ],
      order: {
        lines: { lineNo: 'ASC' },
        operations: {
          sequenceNo: 'ASC',
          materials: { lineNo: 'ASC' },
          resources: { lineNo: 'ASC' },
        },
        outputs: { lineNo: 'ASC' },
      },
    });
    if (!recipe) {
      throw new BusinessException(`Recipe "${id}" not found`);
    }
    return recipe;
  }

  @DefTransaction()
  async replaceRouting(
    id: string,
    dto: ReplaceRecipeRoutingDto,
  ): Promise<RecipeEntity> {
    const recipe = await this.findById(id);
    this.assertDraft(recipe);
    const routing = this.fromDto(dto);
    await this.validateRoutingReferences(routing);
    await this.persistRouting(recipe.id!, routing);
    recipe.contentHash = computeRecipeContentHash(routing);
    await this.recipeRepo.update(recipe.id!, {
      contentHash: recipe.contentHash,
    });
    await this.auditEventRepo.record({
      action: NSAudit.EAction.ROUTING_UPDATED,
      subjectType: 'RECIPE',
      subjectId: recipe.id,
      metadata: { version: recipe.versionNo, contentHash: recipe.contentHash },
    });
    return this.findById(recipe.id!);
  }

  @DefTransaction()
  async approve(id: string): Promise<RecipeEntity> {
    const recipe = await this.findById(id);
    this.transition(recipe, NSRecipe.EStatus.APPROVED);
    validateEffectiveDates(recipe.effectiveFrom, recipe.effectiveTo);
    const routing = this.toRouting(recipe);
    try {
      validateRoutingStructure(routing);
      assertExactlyOnePrimary(routing.outputs);
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
    await this.validateRoutingReferences(routing);
    const actor = getAuthenticatedActor();
    recipe.status = NSRecipe.EStatus.APPROVED;
    recipe.approvedBy = actor.id;
    recipe.approvedAt = new Date();
    recipe.contentHash = computeRecipeContentHash(routing);
    await this.recipeRepo.update(recipe.id!, {
      status: NSRecipe.EStatus.APPROVED,
      approvedBy: actor.id,
      approvedAt: recipe.approvedAt,
      contentHash: recipe.contentHash,
    });
    await this.auditEventRepo.record({
      action: NSAudit.EAction.RECIPE_APPROVED,
      subjectType: 'RECIPE',
      subjectId: recipe.id,
      metadata: { version: recipe.versionNo, contentHash: recipe.contentHash },
    });
    return this.findById(recipe.id!);
  }

  @DefTransaction()
  async activate(id: string): Promise<RecipeEntity> {
    const recipe = await this.findById(id);
    this.transition(recipe, NSRecipe.EStatus.ACTIVE);
    validateEffectiveDates(recipe.effectiveFrom, recipe.effectiveTo);
    const headerQb = this.recipeHeaderRepo.createQueryBuilder('header');
    if ((headerQb as any).queryRunner?.isTransactionActive) {
      headerQb.setLock('pessimistic_write');
    }
    await headerQb
      .where('header.id = :id', { id: recipe.recipeHeaderId })
      .getOneOrFail();

    const previous = await this.recipeRepo.findOne({
      where: {
        recipeHeaderId: recipe.recipeHeaderId,
        status: NSRecipe.EStatus.ACTIVE,
      },
    });
    if (previous && previous.id !== recipe.id) {
      await this.recipeRepo.update(previous.id!, {
        status: NSRecipe.EStatus.OBSOLETE,
      });
      await this.auditEventRepo.record({
        action: NSAudit.EAction.RECIPE_OBSOLETED,
        subjectType: 'RECIPE',
        subjectId: previous.id,
        metadata: { version: previous.versionNo, replacedBy: recipe.id },
      });
    }

    const actor = getAuthenticatedActor();
    recipe.status = NSRecipe.EStatus.ACTIVE;
    recipe.activatedBy = actor.id;
    recipe.activatedAt = new Date();
    await this.recipeRepo.update(recipe.id!, {
      status: NSRecipe.EStatus.ACTIVE,
      activatedBy: actor.id,
      activatedAt: recipe.activatedAt,
    });
    await this.auditEventRepo.record({
      action: NSAudit.EAction.RECIPE_ACTIVATED,
      subjectType: 'RECIPE',
      subjectId: recipe.id,
      metadata: { version: recipe.versionNo },
    });
    return this.findById(recipe.id!);
  }

  @DefTransaction()
  async obsolete(id: string): Promise<RecipeEntity> {
    const recipe = await this.findById(id);
    this.transition(recipe, NSRecipe.EStatus.OBSOLETE);
    await this.recipeRepo.update(recipe.id!, {
      status: NSRecipe.EStatus.OBSOLETE,
    });
    await this.auditEventRepo.record({
      action: NSAudit.EAction.RECIPE_OBSOLETED,
      subjectType: 'RECIPE',
      subjectId: recipe.id,
      metadata: { version: recipe.versionNo },
    });
    return this.findById(recipe.id!);
  }

  @DefTransaction()
  async clone(id: string, dto: CloneRecipeDto): Promise<RecipeEntity> {
    const source = await this.findById(id);
    const duplicate = await this.recipeRepo.findOne({
      where: {
        recipeHeaderId: source.recipeHeaderId,
        versionNo: dto.version,
      },
    });
    if (duplicate) {
      throw new ConflictException(
        `Recipe "${source.code}" version ${dto.version} already exists`,
      );
    }
    const routing = this.toRouting(source);
    const clone = await this.recipeRepo.save({
      recipeHeaderId: source.recipeHeaderId,
      code: source.code,
      name: source.name,
      outputItemId: source.outputItemId,
      outputQty: source.outputQty,
      outputUom: source.outputUom,
      versionNo: dto.version,
      contentHash: computeRecipeContentHash(routing),
      status: NSRecipe.EStatus.DRAFT,
      effectiveFrom: source.effectiveFrom,
      effectiveTo: source.effectiveTo,
      derivedFromVersionId: source.id,
    });
    await this.persistRouting(clone.id!, routing);
    await this.auditEventRepo.record({
      action: NSAudit.EAction.RECIPE_CLONED,
      subjectType: 'RECIPE',
      subjectId: clone.id,
      metadata: {
        version: clone.versionNo,
        derivedFromVersionId: source.id,
      },
    });
    return this.findById(clone.id!);
  }

  private assertDraft(recipe: RecipeEntity): void {
    if (recipe.status !== NSRecipe.EStatus.DRAFT) {
      throw new BadRequestException('Only DRAFT recipe content is mutable');
    }
  }

  private transition(recipe: RecipeEntity, status: NSRecipe.EStatus): void {
    try {
      assertRecipeTransition(recipe.status, status);
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
  }

  private fromDto(dto: ReplaceRecipeRoutingDto): CanonicalRouting {
    const routing: CanonicalRouting = {
      operations: dto.operations.map((operation) => ({
        sequenceNo: operation.sequenceNo,
        operationCode: operation.operationCode,
        name: operation.name,
        workCenterId: operation.workCenterId ?? null,
        standardSetupMinutes: operation.standardSetupMinutes ?? 0,
        standardRunMinutes: operation.standardRunMinutes ?? 0,
        materials: (operation.materials ?? []).map((material) => ({
          lineNo: material.lineNo,
          itemId: material.itemId,
          lineType:
            material.lineType ?? NSRecipe.EMaterialLineType.ING,
          qty: material.qty,
          uom: material.uom,
          scrapPercent: material.scrapPercent ?? 0,
        })),
        resources: (operation.resources ?? []).map((resource) => ({
          lineNo: resource.lineNo,
          resourceId: resource.resourceId,
          requiredQty: resource.requiredQty,
          uom: resource.uom,
          setupMinutes: resource.setupMinutes ?? 0,
          runMinutes: resource.runMinutes ?? 0,
        })),
      })),
      outputs: dto.outputs.map((output) => ({ ...output })),
    };
    try {
      validateRoutingStructure(routing);
      assertExactlyOnePrimary(routing.outputs);
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
    return canonicalizeRouting(routing);
  }

  private toRouting(recipe: RecipeEntity): CanonicalRouting {
    return canonicalizeRouting({
      operations: (recipe.operations ?? []).map((operation) => ({
        sequenceNo: operation.sequenceNo,
        operationCode: operation.operationCode,
        name: operation.name,
        workCenterId: operation.workCenterId,
        standardSetupMinutes: Number(operation.standardSetupMinutes),
        standardRunMinutes: Number(operation.standardRunMinutes),
        materials: (operation.materials ?? []).map((material) => ({
          lineNo: material.lineNo,
          itemId: material.itemId,
          lineType: material.lineType,
          qty: Number(material.qty),
          uom: material.uom,
          scrapPercent: Number(material.scrapPercent),
        })),
        resources: (operation.resources ?? []).map((resource) => ({
          lineNo: resource.lineNo,
          resourceId: resource.resourceId,
          requiredQty: Number(resource.requiredQty),
          uom: resource.uom,
          setupMinutes: Number(resource.setupMinutes),
          runMinutes: Number(resource.runMinutes),
        })),
      })),
      outputs: (recipe.outputs ?? []).map((output) => ({
        lineNo: output.lineNo,
        itemId: output.itemId,
        type: output.type,
        qty: Number(output.qty),
        uom: output.uom,
        operationCode: output.recipeOperation?.operationCode,
      })),
    });
  }

  private async validateRoutingReferences(
    routing: CanonicalRouting,
  ): Promise<void> {
    const itemIds = [
      ...new Set([
        ...routing.operations.flatMap((operation) =>
          operation.materials.map((material) => material.itemId),
        ),
        ...routing.outputs.map((output) => output.itemId),
      ]),
    ];
    const items = itemIds.length
      ? await this.itemRepo.find({ where: { id: In(itemIds) } })
      : [];
    const itemById = new Map(items.map((item) => [item.id!, item]));
    for (const operation of routing.operations) {
      for (const material of operation.materials) {
        const item = itemById.get(material.itemId);
        if (!item || item.status !== NSItem.EStatus.ACTIVE) {
          throw new BadRequestException(
            `Material item "${material.itemId}" is missing or inactive`,
          );
        }
        if (
          ![
            NSItem.EType.RAW,
            NSItem.EType.SEMI,
            NSItem.EType.CONSUMABLE,
          ].includes(item.type)
        ) {
          throw new BadRequestException(
            `Material item "${item.code}" must be RAW, SEMI, or CONSUMABLE`,
          );
        }
      }
    }
    for (const output of routing.outputs) {
      const item = itemById.get(output.itemId);
      if (
        !item ||
        item.status !== NSItem.EStatus.ACTIVE ||
        ![NSItem.EType.FG, NSItem.EType.SEMI].includes(item.type)
      ) {
        throw new BadRequestException(
          `Output item "${output.itemId}" must be an active FG or SEMI item`,
        );
      }
    }

    const workCenterIds = [
      ...new Set(
        routing.operations
          .map((operation) => operation.workCenterId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    if (workCenterIds.length) {
      const workCenters = await this.workCenterRepo.find({
        where: { id: In(workCenterIds), isActive: true },
      });
      if (workCenters.length !== workCenterIds.length) {
        throw new BadRequestException(
          'Every operation work center must exist and be active',
        );
      }
    }

    const resourceIds = [
      ...new Set(
        routing.operations.flatMap((operation) =>
          operation.resources.map((resource) => resource.resourceId),
        ),
      ),
    ];
    if (resourceIds.length) {
      const resources = await this.resourceRepo.find({
        where: { id: In(resourceIds), isActive: true },
        relations: ['workCenter'],
      });
      if (
        resources.length !== resourceIds.length ||
        resources.some(
          (resource) =>
            resource.workCenterId && !resource.workCenter?.isActive,
        )
      ) {
        throw new BadRequestException(
          'Every routing resource and its assigned work center must be active',
        );
      }
      const resourceById = new Map(
        resources.map((resource) => [resource.id!, resource]),
      );
      for (const operation of routing.operations) {
        for (const requirement of operation.resources) {
          const resource = resourceById.get(requirement.resourceId)!;
          if (
            resource.workCenterId &&
            resource.workCenterId !== (operation.workCenterId ?? null)
          ) {
            throw new BadRequestException(
              `Resource "${resource.code}" is not compatible with operation "${operation.operationCode}" work center`,
            );
          }
        }
      }
    }
  }

  private async persistRouting(
    recipeId: string,
    routing: CanonicalRouting,
  ): Promise<void> {
    await this.outputRepo.delete({ recipeId });
    await this.operationRepo.delete({ recipeId });
    await this.recipeLineRepo.delete({ recipeId });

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
