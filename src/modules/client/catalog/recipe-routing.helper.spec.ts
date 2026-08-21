import { NSRecipe } from '~/common/enums';
import {
  assertExactlyOnePrimary,
  CanonicalRouting,
  computeRecipeContentHash,
  mapLegacyRecipeRouting,
  validateRoutingStructure,
} from './recipe-routing.helper';

const routing: CanonicalRouting = {
  operations: [
    {
      sequenceNo: 20,
      operationCode: 'pack',
      name: ' Pack ',
      workCenterId: null,
      standardSetupMinutes: 0,
      standardRunMinutes: 5,
      materials: [],
      resources: [],
    },
    {
      sequenceNo: 10,
      operationCode: 'mix',
      name: 'Mix',
      workCenterId: null,
      standardSetupMinutes: 2,
      standardRunMinutes: 10,
      materials: [
        {
          lineNo: 10,
          itemId: 'item-1',
          lineType: NSRecipe.EMaterialLineType.ING,
          qty: 2,
          uom: 'kg',
          scrapPercent: 0,
        },
      ],
      resources: [],
    },
  ],
  outputs: [
    {
      lineNo: 10,
      itemId: 'fg-1',
      type: NSRecipe.EOutputType.PRIMARY,
      qty: 1,
      uom: 'pcs',
      operationCode: 'pack',
    },
  ],
};

describe('recipe routing helpers', () => {
  it('hashes equivalent canonical routing deterministically', () => {
    const reversed = {
      operations: [...routing.operations].reverse(),
      outputs: [...routing.outputs],
    };
    expect(computeRecipeContentHash(routing)).toBe(
      computeRecipeContentHash(reversed),
    );
  });

  it('maps legacy lines to OP-001 and one PRIMARY output', () => {
    const mapped = mapLegacyRecipeRouting({
      outputItemId: 'fg-1',
      outputQty: 1,
      outputUom: 'PCS',
      lines: [
        { lineNo: 10, itemId: 'rm-1', qty: 2, uom: 'KG' },
      ],
    });
    expect(mapped.operations[0].operationCode).toBe('OP-001');
    expect(mapped.operations[0].materials).toHaveLength(1);
    expect(mapped.outputs[0].type).toBe(NSRecipe.EOutputType.PRIMARY);
  });

  it('requires exactly one PRIMARY output', () => {
    expect(() => assertExactlyOnePrimary([])).toThrow(
      'exactly one PRIMARY',
    );
    expect(() =>
      assertExactlyOnePrimary([
        routing.outputs[0],
        { ...routing.outputs[0], lineNo: 20 },
      ]),
    ).toThrow('exactly one PRIMARY');
  });

  it('rejects duplicate operation sequences', () => {
    expect(() =>
      validateRoutingStructure({
        ...routing,
        operations: routing.operations.map((operation) => ({
          ...operation,
          sequenceNo: 10,
        })),
      }),
    ).toThrow('Duplicate operation sequenceNo');
  });
});
