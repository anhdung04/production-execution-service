import { NSProduction } from '~/common/enums';
import {
  assertReleasePrerequisites,
  buildProductionOrderReleasedPayload,
} from './release-order';

const assignedOrder = {
  siteId: 'site-id',
  siteCode: 'SITE',
  factoryId: 'factory-id',
  factoryCode: 'FACTORY',
  productionLineId: 'line-id',
  lineCode: 'LINE',
  workCenterId: 'work-center-id',
  workCenterCode: 'WC',
  shiftId: 'shift-id',
  shiftCode: 'SHIFT',
};

describe('release prerequisites', () => {
  it('accepts exactly one confirmed schedule per batch', () => {
    expect(() =>
      assertReleasePrerequisites(
        assignedOrder,
        [{ id: 'batch-1' }, { id: 'batch-2' }],
        [
          {
            batchId: 'batch-1',
            status: NSProduction.EScheduleStatus.CONFIRMED,
          },
          {
            batchId: 'batch-2',
            status: NSProduction.EScheduleStatus.CONFIRMED,
          },
        ],
      ),
    ).not.toThrow();
  });

  it('rejects a batch without a confirmed schedule', () => {
    expect(() =>
      assertReleasePrerequisites(
        assignedOrder,
        [{ id: 'batch-1' }],
        [
          {
            batchId: 'batch-1',
            status: NSProduction.EScheduleStatus.CANCELLED,
          },
        ],
      ),
    ).toThrow('requires exactly one CONFIRMED schedule');
  });

  it('rejects an incomplete organization assignment', () => {
    expect(() =>
      assertReleasePrerequisites(
        { ...assignedOrder, shiftId: null },
        [{ id: 'batch-1' }],
        [
          {
            batchId: 'batch-1',
            status: NSProduction.EScheduleStatus.CONFIRMED,
          },
        ],
      ),
    ).toThrow('complete organization assignment');
  });
});

describe('release payload', () => {
  it('preserves legacy fields and adds immutable routing snapshots', () => {
    const payload = buildProductionOrderReleasedPayload({
      orderId: 'order-id',
      orderNo: 'PO-1',
      itemId: 'item-id',
      recipeHeaderId: 'header-id',
      recipeVersionId: 'recipe-id',
      recipeContentHash: 'hash',
      recipeCode: 'RCP',
      recipeVersion: 3,
      plannedQty: 10,
      uom: 'PCS',
      lineCode: 'LINE',
      batchNumbers: ['B-1'],
      batches: [
        {
          batchId: 'batch-id',
          batchNumber: 'B-1',
          plannedQty: 10,
          plannedStartAt: '2026-08-10T00:00:00.000Z',
          plannedEndAt: '2026-08-10T01:00:00.000Z',
          shiftCode: 'SHIFT',
        },
      ],
      operations: [
        {
          id: 'operation-id',
          sequenceNo: 10,
          operationCode: 'MIX',
          name: 'Mix',
          workCenterId: 'wc-id',
          workCenterCode: 'WC',
          plannedSetupMinutes: 5,
          plannedRunMinutes: 20,
        },
      ],
      materials: [
        {
          productionOrderOperationId: 'operation-id',
          lineNo: 10,
          sourceLineNo: 1,
          itemId: 'raw-id',
          itemCode: 'RAW',
          itemName: 'Raw',
          lineType: NSProduction.ELineType.ING,
          planQty: 4,
          actualQty: 0,
          uom: 'KG',
          scrapPercent: 5,
        },
        {
          productionOrderOperationId: 'operation-id',
          lineNo: 20,
          sourceLineNo: 1,
          itemId: 'item-id',
          itemCode: 'FG',
          itemName: 'Finished',
          lineType: NSProduction.ELineType.PRO,
          planQty: 10,
          actualQty: 0,
          uom: 'PCS',
          scrapPercent: 0,
        },
      ],
      resources: [
        {
          productionOrderOperationId: 'operation-id',
          lineNo: 1,
          resourceId: 'resource-id',
          resourceCode: 'MIXER',
          resourceName: 'Mixer',
          resourceType: 'MACHINE',
          planQty: 2,
          actualQty: 0,
          uom: 'H',
          plannedSetupMinutes: 1,
          plannedRunMinutes: 2,
        },
      ],
      releasedAt: new Date('2026-08-09T00:00:00.000Z'),
    });

    expect(payload).toMatchObject({
      eventType: 'ProductionOrderReleased',
      orderNo: 'PO-1',
      recipeCode: 'RCP',
      recipeVersion: 3,
      batchNumbers: ['B-1'],
      recipeHeaderId: 'header-id',
      recipeVersionId: 'recipe-id',
      recipeContentHash: 'hash',
    });
    expect(payload.operations[0]).toMatchObject({
      operationCode: 'MIX',
      materials: [expect.objectContaining({ itemCode: 'RAW' })],
      resources: [expect.objectContaining({ resourceCode: 'MIXER' })],
      outputs: [expect.objectContaining({ itemCode: 'FG' })],
    });
  });
});
