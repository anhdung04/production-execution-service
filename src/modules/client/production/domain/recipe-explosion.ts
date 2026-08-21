import { BusinessException } from "~/@systems/exceptions";
import { NSProduction, NSRecipe } from "~/common/enums";
import { ItemEntity } from "~/domains/primary/item/item.entity";
import { RecipeEntity } from "~/domains/primary/recipe/recipe.entity";
import { UomConversionEntity } from "~/domains/primary/uom-conversion/uom-conversion.entity";

export interface ExplosionMaterialLine {
  sourceRecipeOperationMaterialId: string | null;
  sourceRecipeOutputId: string | null;
  sourceRecipeOperationId: string | null;
  operationCode: string | null;
  operationSequenceNo: number | null;
  sourceLineNo: number;
  itemId: string;
  itemCode: string;
  itemName: string;
  lineType: NSProduction.ELineType;
  planQty: number;
  uom: string;
  lineNo: number;
  scrapPercent: number;
}

export interface ExplosionResourceLine {
  sourceRecipeOperationResourceId: string | null;
  sourceRecipeOperationId: string;
  operationCode: string;
  operationSequenceNo: number;
  lineNo: number;
  resourceId: string;
  resourceCode: string;
  resourceName: string;
  resourceType: NSRecipe.EResourceType;
  planQty: number;
  actualQty: number;
  uom: string;
  plannedSetupMinutes: number;
  plannedRunMinutes: number;
}

export interface ExplosionOperation {
  sourceRecipeOperationId: string | null;
  sequenceNo: number;
  operationCode: string;
  name: string;
  workCenterId: string | null;
  workCenterCode: string | null;
  plannedSetupMinutes: number;
  plannedRunMinutes: number;
}

export interface ExplosionResult {
  ratio: number;
  orderQtyInOutputUom: number;
  operations: ExplosionOperation[];
  materials: ExplosionMaterialLine[];
  resources: ExplosionResourceLine[];
}

export function convertQuantity(
  quantity: number,
  fromUom: string,
  toUom: string,
  conversions: UomConversionEntity[],
  context: string,
): number {
  if (fromUom === toUom) {
    return quantity;
  }

  const direct = conversions.find(
    (c) => c.fromUom === fromUom && c.toUom === toUom,
  );
  if (direct?.factor) {
    return quantity * Number(direct.factor);
  }

  const reverse = conversions.find(
    (c) => c.fromUom === toUom && c.toUom === fromUom,
  );
  if (reverse?.factor) {
    return quantity / Number(reverse.factor);
  }

  throw new BusinessException(
    `Missing UoM conversion for ${context}: cannot convert ${fromUom} to ${toUom}`,
  );
}

export function computeExplosion(input: {
  plannedQty: number;
  orderUom: string;
  outputItem: ItemEntity;
  recipe: RecipeEntity;
}): ExplosionResult {
  const { plannedQty, orderUom, outputItem, recipe } = input;
  const conversions = outputItem.uomConversions ?? [];
  if (!recipe.operations || !recipe.outputs) {
    throw new BusinessException(
      `Recipe "${recipe.code}" v${recipe.version} routing relations are not loaded`,
    );
  }
  if (!recipe.operations.length) {
    throw new BusinessException(
      `Recipe "${recipe.code}" v${recipe.version} has no operations`,
    );
  }
  const primaryOutputs = recipe.outputs.filter(
    (output) => output.type === NSRecipe.EOutputType.PRIMARY,
  );
  if (primaryOutputs.length !== 1) {
    throw new BusinessException(
      `Recipe "${recipe.code}" v${recipe.version} must contain exactly one PRIMARY output`,
    );
  }
  const primaryOutput = primaryOutputs[0];
  if (!primaryOutput.item) {
    throw new BusinessException(
      `Recipe output ${primaryOutput.lineNo}: item not loaded`,
    );
  }
  const outputQty = Number(primaryOutput.qty);
  if (outputQty <= 0) {
    throw new BusinessException(
      `Recipe "${recipe.code}" v${recipe.version} PRIMARY output qty must be > 0`,
    );
  }

  const orderQtyInOutputUom = convertQuantity(
    plannedQty,
    orderUom,
    primaryOutput.uom,
    conversions,
    `item "${outputItem.code}"`,
  );
  const ratio = orderQtyInOutputUom / outputQty;
  const sortedOperations = [...recipe.operations].sort(
    (a, b) => a.sequenceNo - b.sequenceNo,
  );
  const operations: ExplosionOperation[] = [];
  const materials: ExplosionMaterialLine[] = [];
  const resources: ExplosionResourceLine[] = [];
  let globalLineNo = 10;

  for (const operation of sortedOperations) {
    if (!operation.materials || !operation.resources) {
      throw new BusinessException(
        `Recipe operation "${operation.operationCode}" relations are not loaded`,
      );
    }
    operations.push({
      sourceRecipeOperationId: operation.id ?? null,
      sequenceNo: operation.sequenceNo,
      operationCode: operation.operationCode,
      name: operation.name,
      workCenterId: operation.workCenterId ?? null,
      workCenterCode: operation.workCenter?.code ?? null,
      plannedSetupMinutes: Number(operation.standardSetupMinutes),
      plannedRunMinutes: ratio * Number(operation.standardRunMinutes),
    });
    for (const line of [...operation.materials].sort(
      (a, b) => a.lineNo - b.lineNo,
    )) {
      if (!line.item) {
        throw new BusinessException(
          `Recipe material ${operation.operationCode}/${line.lineNo}: item not loaded`,
        );
      }
      const scrapPercent = Number(line.scrapPercent);
      materials.push({
        sourceRecipeOperationMaterialId: line.id ?? null,
        sourceRecipeOutputId: null,
        sourceRecipeOperationId: operation.id ?? null,
        operationCode: operation.operationCode,
        operationSequenceNo: operation.sequenceNo,
        sourceLineNo: line.lineNo,
        itemId: line.item.id!,
        itemCode: line.item.code,
        itemName: line.item.name,
        lineType: NSProduction.ELineType.ING,
        planQty: ratio * Number(line.qty) * (1 + scrapPercent / 100),
        uom: line.uom,
        lineNo: globalLineNo,
        scrapPercent,
      });
      globalLineNo += 10;
    }
    for (const line of [...operation.resources].sort(
      (a, b) => a.lineNo - b.lineNo,
    )) {
      if (!line.resource) {
        throw new BusinessException(
          `Recipe resource ${operation.operationCode}/${line.lineNo}: resource not loaded`,
        );
      }
      resources.push({
        sourceRecipeOperationResourceId: line.id ?? null,
        sourceRecipeOperationId: operation.id!,
        operationCode: operation.operationCode,
        operationSequenceNo: operation.sequenceNo,
        lineNo: line.lineNo,
        resourceId: line.resource.id!,
        resourceCode: line.resource.code,
        resourceName: line.resource.name,
        resourceType: line.resource.type,
        planQty: ratio * Number(line.requiredQty),
        actualQty: 0,
        uom: line.uom,
        plannedSetupMinutes: Number(line.setupMinutes),
        plannedRunMinutes: ratio * Number(line.runMinutes),
      });
    }
  }

  for (const output of [...recipe.outputs].sort(
    (a, b) => a.lineNo - b.lineNo,
  )) {
    if (!output.item) {
      throw new BusinessException(
        `Recipe output ${output.lineNo}: item not loaded`,
      );
    }
    const operation = output.recipeOperationId
      ? sortedOperations.find((candidate) => candidate.id === output.recipeOperationId)
      : sortedOperations[sortedOperations.length - 1];
    materials.push({
      sourceRecipeOperationMaterialId: null,
      sourceRecipeOutputId: output.id ?? null,
      sourceRecipeOperationId: operation?.id ?? null,
      operationCode: operation?.operationCode ?? null,
      operationSequenceNo: operation?.sequenceNo ?? null,
      sourceLineNo: output.lineNo,
      itemId: output.item.id!,
      itemCode: output.item.code,
      itemName: output.item.name,
      lineType:
        output.type === NSRecipe.EOutputType.PRIMARY
          ? NSProduction.ELineType.PRO
          : NSProduction.ELineType.BY_PRO,
      planQty:
        output.type === NSRecipe.EOutputType.PRIMARY
          ? plannedQty
          : ratio * Number(output.qty),
      uom:
        output.type === NSRecipe.EOutputType.PRIMARY ? orderUom : output.uom,
      lineNo: globalLineNo,
      scrapPercent: 0,
    });
    globalLineNo += 10;
  }

  return { ratio, orderQtyInOutputUom, operations, materials, resources };
}
