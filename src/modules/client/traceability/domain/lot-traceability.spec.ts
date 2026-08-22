import { NSMaterial } from '~/common/enums';
import {
  assertLotConsumable,
  assertLotNumberRequired,
  buildFinishedGoodLotNumber,
  scaleGenealogyQtys,
} from './lot-traceability';

describe('lot-traceability domain', () => {
  describe('assertLotNumberRequired', () => {
    it('allows missing lot when not lot-controlled', () => {
      expect(() => assertLotNumberRequired(false, null)).not.toThrow();
      expect(() => assertLotNumberRequired(false, '')).not.toThrow();
    });

    it('requires non-empty lot when lot-controlled', () => {
      expect(() => assertLotNumberRequired(true, null)).toThrow(
        'Lot number is required',
      );
      expect(() => assertLotNumberRequired(true, '  ')).toThrow(
        'Lot number is required',
      );
      expect(() => assertLotNumberRequired(true, 'LOT-1')).not.toThrow();
    });
  });

  describe('assertLotConsumable', () => {
    const at = new Date('2026-08-21T12:00:00.000Z');

    it('allows active AVAILABLE lot without expiry', () => {
      expect(() =>
        assertLotConsumable(
          {
            isActive: true,
            status: NSMaterial.EInventoryLotStatus.AVAILABLE,
            expiryDate: null,
          },
          at,
        ),
      ).not.toThrow();
    });

    it('rejects inactive, non-AVAILABLE, or expired lots', () => {
      expect(() =>
        assertLotConsumable(
          {
            isActive: false,
            status: NSMaterial.EInventoryLotStatus.AVAILABLE,
          },
          at,
        ),
      ).toThrow('inactive');

      expect(() =>
        assertLotConsumable(
          {
            isActive: true,
            status: NSMaterial.EInventoryLotStatus.HOLD,
          },
          at,
        ),
      ).toThrow('not consumable');

      expect(() =>
        assertLotConsumable(
          {
            isActive: true,
            status: NSMaterial.EInventoryLotStatus.AVAILABLE,
            expiryDate: new Date('2026-08-20T00:00:00.000Z'),
          },
          at,
        ),
      ).toThrow('expired');
    });

    it('allows lot that expires after at', () => {
      expect(() =>
        assertLotConsumable(
          {
            isActive: true,
            status: NSMaterial.EInventoryLotStatus.AVAILABLE,
            expiryDate: new Date('2026-08-22T00:00:00.000Z'),
          },
          at,
        ),
      ).not.toThrow();
    });
  });

  describe('buildFinishedGoodLotNumber', () => {
    it('prefers dto lot number', () => {
      expect(
        buildFinishedGoodLotNumber('FL-1', 'PO-1', 'BATCH-001', 'DTO-LOT'),
      ).toBe('DTO-LOT');
    });

    it('derives from finishedLotNumber or orderNo + batchNumber', () => {
      expect(
        buildFinishedGoodLotNumber('FL-1', 'PO-1', 'BATCH-001', null),
      ).toBe('FL-1-BATCH-001');
      expect(
        buildFinishedGoodLotNumber(null, 'PO-1', 'BATCH-001', undefined),
      ).toBe('PO-1-BATCH-001');
    });
  });

  describe('scaleGenealogyQtys', () => {
    it('copies input qtys 1:1', () => {
      const edges = scaleGenealogyQtys('fg-1', 'OUT-1', 'item-fg', [
        {
          id: 'bml-1',
          lotNumber: 'IN-1',
          itemId: 'item-rm',
          itemCode: 'RM-FLOUR',
          qty: 12.5,
          uom: 'G',
        },
      ]);
      expect(edges).toEqual([
        {
          finishedGoodLotId: 'fg-1',
          batchMaterialLotId: 'bml-1',
          inputLotNumber: 'IN-1',
          inputItemId: 'item-rm',
          inputItemCode: 'RM-FLOUR',
          outputLotNumber: 'OUT-1',
          outputItemId: 'item-fg',
          qty: 12.5,
          uom: 'G',
        },
      ]);
    });
  });
});
