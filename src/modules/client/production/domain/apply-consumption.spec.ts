import { NSProduction } from '~/common/enums';
import {
  assertConsumptionAgainstPrep,
  resolveConsumableMaterial,
} from './apply-consumption';

describe('apply-consumption prep gate', () => {
  const material = {
    id: 'm1',
    itemId: 'i1',
    itemCode: 'RM-FLOUR',
    lineType: NSProduction.ELineType.ING,
    planQty: 100,
    actualQty: 10,
    issuedQty: 50,
    returnedQty: 5,
    uom: 'G',
  };

  it('skips gate when no active material prep', () => {
    expect(() =>
      assertConsumptionAgainstPrep(false, material, 999),
    ).not.toThrow();
  });

  it('enforces net issued when prep is active', () => {
    // remaining = 50 - 5 - 10 = 35
    expect(() =>
      assertConsumptionAgainstPrep(true, material, 35),
    ).not.toThrow();
    expect(() =>
      assertConsumptionAgainstPrep(true, material, 36),
    ).toThrow('exceeds net issued remaining');
  });

  it('rejects consume when prep active but nothing issued', () => {
    expect(() =>
      assertConsumptionAgainstPrep(
        true,
        { ...material, issuedQty: 0, returnedQty: 0, actualQty: 0 },
        1,
      ),
    ).toThrow('exceeds net issued remaining');
  });

  it('resolveConsumableMaterial still finds ING lines', () => {
    expect(resolveConsumableMaterial([material], 'RM-FLOUR', 'G').id).toBe(
      'm1',
    );
  });
});
