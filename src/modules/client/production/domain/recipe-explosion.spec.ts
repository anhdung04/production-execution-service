import { NSProduction, NSRecipe } from '~/common/enums';
import { ItemEntity, RecipeEntity } from '~/domains/primary';
import { computeExplosion } from './recipe-explosion';

function fixture(): { outputItem: ItemEntity; recipe: RecipeEntity } {
  const outputItem = {
    id: 'fg',
    code: 'FG',
    name: 'Finished',
    uomConversions: [{ fromUom: 'BOX', toUom: 'PCS', factor: 10 }],
  } as ItemEntity;
  const raw = { id: 'raw', code: 'RAW', name: 'Raw' } as ItemEntity;
  const byProduct = { id: 'by', code: 'BY', name: 'By-product' } as ItemEntity;
  const resource = {
    id: 'machine',
    code: 'MIXER',
    name: 'Mixer',
    type: NSRecipe.EResourceType.MACHINE,
  };
  const operations = [
    {
      id: 'op-20',
      sequenceNo: 20,
      operationCode: 'PACK',
      name: 'Pack',
      workCenterId: null,
      standardSetupMinutes: 3,
      standardRunMinutes: 4,
      materials: [],
      resources: [],
    },
    {
      id: 'op-10',
      sequenceNo: 10,
      operationCode: 'MIX',
      name: 'Mix',
      workCenterId: 'wc',
      workCenter: { code: 'WC-MIX' },
      standardSetupMinutes: 5,
      standardRunMinutes: 12,
      materials: [
        {
          id: 'material-1',
          lineNo: 7,
          item: raw,
          qty: 2,
          uom: 'KG',
          scrapPercent: 10,
        },
      ],
      resources: [
        {
          id: 'resource-1',
          lineNo: 2,
          resource,
          requiredQty: 1.5,
          uom: 'H',
          setupMinutes: 2,
          runMinutes: 6,
        },
      ],
    },
  ];
  const recipe = {
    id: 'recipe',
    code: 'RCP',
    versionNo: 2,
    operations,
    outputs: [
      {
        lineNo: 20,
        item: byProduct,
        itemId: byProduct.id,
        type: NSRecipe.EOutputType.BY_PRODUCT,
        qty: 0.5,
        uom: 'KG',
        recipeOperationId: 'op-10',
      },
      {
        lineNo: 10,
        item: outputItem,
        itemId: outputItem.id,
        type: NSRecipe.EOutputType.PRIMARY,
        qty: 10,
        uom: 'PCS',
        recipeOperationId: 'op-20',
      },
    ],
  } as RecipeEntity;
  return { outputItem, recipe };
}

describe('computeExplosion', () => {
  it('scales routing snapshots, scrap, resources, and outputs', () => {
    const result = computeExplosion({
      plannedQty: 2,
      orderUom: 'BOX',
      ...fixture(),
    });

    expect(result.ratio).toBe(2);
    expect(result.operations.map((operation) => operation.operationCode)).toEqual([
      'MIX',
      'PACK',
    ]);
    expect(result.operations[0]).toMatchObject({
      plannedSetupMinutes: 5,
      plannedRunMinutes: 24,
      workCenterCode: 'WC-MIX',
    });
    expect(result.materials).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          lineType: NSProduction.ELineType.ING,
          planQty: 4.4,
          lineNo: 10,
          sourceLineNo: 7,
          scrapPercent: 10,
        }),
        expect.objectContaining({
          lineType: NSProduction.ELineType.PRO,
          planQty: 2,
          uom: 'BOX',
          lineNo: 20,
        }),
        expect.objectContaining({
          lineType: NSProduction.ELineType.BY_PRO,
          planQty: 1,
          lineNo: 30,
        }),
      ]),
    );
    expect(result.resources[0]).toMatchObject({
      planQty: 3,
      plannedSetupMinutes: 2,
      plannedRunMinutes: 12,
    });
  });

  it('rejects a missing or duplicate primary output', () => {
    const input = fixture();
    input.recipe.outputs = input.recipe.outputs!.filter(
      (output) => output.type !== NSRecipe.EOutputType.PRIMARY,
    );
    expect(() =>
      computeExplosion({ plannedQty: 1, orderUom: 'PCS', ...input }),
    ).toThrow('exactly one PRIMARY output');
  });

  it('rejects a missing UoM conversion', () => {
    const input = fixture();
    expect(() =>
      computeExplosion({ plannedQty: 1, orderUom: 'PALLET', ...input }),
    ).toThrow('Missing UoM conversion');
  });
});
