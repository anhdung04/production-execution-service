import { BusinessException } from "~/@systems/exceptions";
import { NSProduction } from "~/common/enums";
import { ItemEntity } from "~/domains/primary/item/item.entity";
import { RecipeEntity } from "~/domains/primary/recipe/recipe.entity";
import { UomConversionEntity } from "~/domains/primary/uom-conversion/uom-conversion.entity";

export interface ExplosionMaterialLine {
  itemId: string;
  itemCode: string;
  itemName: string;
  lineType: NSProduction.ELineType;
  planQty: number;
  uom: string;
  lineNo: number;
}

export interface ExplosionResult {
  ratio: number;
  orderQtyInOutputUom: number;
  materials: ExplosionMaterialLine[];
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
  const outputQty = Number(recipe.outputQty);

  if (outputQty <= 0) {
    throw new BusinessException(
      `Recipe "${recipe.code}" v${recipe.version} outputQty must be > 0`,
    );
  }

  if (!recipe.lines?.length) {
    throw new BusinessException(
      `Recipe "${recipe.code}" v${recipe.version} has no BOM lines`,
    );
  }

  const orderQtyInOutputUom = convertQuantity(
    plannedQty,
    orderUom,
    recipe.outputUom,
    conversions,
    `item "${outputItem.code}"`,
  );

  // Ratio cho biết PO lớn gấp bao nhiêu lần so với Recipe chuẩn.
  // ratio = plannedQty (đã convert về outputUom của Recipe) / recipe.outputQty
  const ratio = orderQtyInOutputUom / outputQty;

  const materials: ExplosionMaterialLine[] = [
    {
      itemId: outputItem.id!,
      itemCode: outputItem.code,
      itemName: outputItem.name,
      lineType: NSProduction.ELineType.PRO,
      planQty: plannedQty,
      uom: orderUom,
      lineNo: 1,
    },
  ];

  for (const line of recipe.lines) {
    const component = line.componentItem;
    if (!component) {
      throw new BusinessException(
        `Recipe line ${line.lineNo}: component item not loaded`,
      );
    }

    materials.push({
      itemId: component.id!,
      itemCode: component.code,
      itemName: component.name,
      lineType: NSProduction.ELineType.ING,
      planQty: ratio * Number(line.qty),
      uom: line.uom,
      lineNo: line.lineNo,
    });
  }

  return { ratio, orderQtyInOutputUom, materials };
}
