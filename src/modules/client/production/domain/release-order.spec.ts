import { NSProduction } from '~/common/enums';
import { assertReleasePrerequisites } from './release-order';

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
