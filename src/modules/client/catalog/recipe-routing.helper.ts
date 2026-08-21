import { createHash } from 'crypto';
import { NSRecipe } from '~/common/enums';

export interface RoutingMaterial {
  lineNo: number;
  itemId: string;
  lineType: NSRecipe.EMaterialLineType;
  qty: number;
  uom: string;
  scrapPercent: number;
}

export interface RoutingResource {
  lineNo: number;
  resourceId: string;
  requiredQty: number;
  uom: string;
  setupMinutes: number;
  runMinutes: number;
}

export interface RoutingOutput {
  lineNo: number;
  itemId: string;
  type: NSRecipe.EOutputType;
  qty: number;
  uom: string;
  operationCode?: string | null;
}

export interface RoutingOperation {
  sequenceNo: number;
  operationCode: string;
  name: string;
  workCenterId?: string | null;
  standardSetupMinutes: number;
  standardRunMinutes: number;
  materials: RoutingMaterial[];
  resources: RoutingResource[];
}

export interface CanonicalRouting {
  operations: RoutingOperation[];
  outputs: RoutingOutput[];
}

const byNumber = <T extends { lineNo: number }>(a: T, b: T) =>
  a.lineNo - b.lineNo;

export function canonicalizeRouting(routing: CanonicalRouting): CanonicalRouting {
  return {
    operations: routing.operations
      .map((operation) => ({
        ...operation,
        operationCode: operation.operationCode.trim().toUpperCase(),
        name: operation.name.trim(),
        workCenterId: operation.workCenterId ?? null,
        standardSetupMinutes: Number(operation.standardSetupMinutes),
        standardRunMinutes: Number(operation.standardRunMinutes),
        materials: operation.materials
          .map((material) => ({
            ...material,
            qty: Number(material.qty),
            scrapPercent: Number(material.scrapPercent),
            uom: material.uom.trim().toUpperCase(),
          }))
          .sort(byNumber),
        resources: operation.resources
          .map((resource) => ({
            ...resource,
            requiredQty: Number(resource.requiredQty),
            setupMinutes: Number(resource.setupMinutes),
            runMinutes: Number(resource.runMinutes),
            uom: resource.uom.trim().toUpperCase(),
          }))
          .sort(byNumber),
      }))
      .sort((a, b) => a.sequenceNo - b.sequenceNo),
    outputs: routing.outputs
      .map((output) => ({
        ...output,
        operationCode: output.operationCode?.trim().toUpperCase() ?? null,
        qty: Number(output.qty),
        uom: output.uom.trim().toUpperCase(),
      }))
      .sort(byNumber),
  };
}

export function computeRecipeContentHash(routing: CanonicalRouting): string {
  return createHash('sha256')
    .update(JSON.stringify(canonicalizeRouting(routing)))
    .digest('hex');
}

function assertUnique(values: Array<string | number>, label: string): void {
  if (new Set(values).size !== values.length) {
    throw new Error(`Duplicate ${label}`);
  }
}

export function validateRoutingStructure(routing: CanonicalRouting): void {
  if (!routing.operations.length) {
    throw new Error('At least one operation is required');
  }
  assertUnique(
    routing.operations.map((operation) => operation.sequenceNo),
    'operation sequenceNo',
  );
  assertUnique(
    routing.operations.map((operation) =>
      operation.operationCode.trim().toUpperCase(),
    ),
    'operationCode',
  );
  for (const operation of routing.operations) {
    assertUnique(
      operation.materials.map((material) => material.lineNo),
      `material lineNo in ${operation.operationCode}`,
    );
    assertUnique(
      operation.resources.map((resource) => resource.lineNo),
      `resource lineNo in ${operation.operationCode}`,
    );
  }
  assertUnique(
    routing.outputs.map((output) => output.lineNo),
    'output lineNo',
  );
}

export function assertExactlyOnePrimary(outputs: RoutingOutput[]): void {
  const count = outputs.filter(
    (output) => output.type === NSRecipe.EOutputType.PRIMARY,
  ).length;
  if (count !== 1) {
    throw new Error('Routing must contain exactly one PRIMARY output');
  }
}

export interface LegacyRecipePayload {
  outputItemId: string;
  outputQty: number;
  outputUom: string;
  lines: Array<{
    lineNo: number;
    itemId: string;
    qty: number;
    uom: string;
    scrapPercent?: number;
  }>;
}

export function mapLegacyRecipeRouting(
  payload: LegacyRecipePayload,
): CanonicalRouting {
  return {
    operations: [
      {
        sequenceNo: 10,
        operationCode: 'OP-001',
        name: 'Legacy operation',
        workCenterId: null,
        standardSetupMinutes: 0,
        standardRunMinutes: 0,
        materials: payload.lines.map((line) => ({
          lineNo: line.lineNo,
          itemId: line.itemId,
          lineType: NSRecipe.EMaterialLineType.ING,
          qty: line.qty,
          uom: line.uom,
          scrapPercent: line.scrapPercent ?? 0,
        })),
        resources: [],
      },
    ],
    outputs: [
      {
        lineNo: 10,
        itemId: payload.outputItemId,
        type: NSRecipe.EOutputType.PRIMARY,
        qty: payload.outputQty,
        uom: payload.outputUom,
        operationCode: 'OP-001',
      },
    ],
  };
}
