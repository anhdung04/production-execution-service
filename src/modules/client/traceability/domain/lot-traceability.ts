import { BusinessException } from '~/@systems/exceptions';
import { NSMaterial } from '~/common/enums';

export function assertLotNumberRequired(
  lotControlled: boolean,
  lotNumber: string | null | undefined,
): void {
  if (!lotControlled) {
    return;
  }
  if (!lotNumber?.trim()) {
    throw new BusinessException(
      'Lot number is required for lot-controlled items',
    );
  }
}

export interface LotConsumableSnapshot {
  isActive: boolean;
  status: NSMaterial.EInventoryLotStatus | string;
  expiryDate?: Date | string | null;
}

/**
 * Lot must be active, AVAILABLE, and not past expiryDate.
 */
export function assertLotConsumable(
  lot: LotConsumableSnapshot,
  at: Date,
): void {
  if (!lot.isActive) {
    throw new BusinessException('Inventory lot is inactive');
  }
  if (lot.status !== NSMaterial.EInventoryLotStatus.AVAILABLE) {
    throw new BusinessException(
      `Inventory lot is not consumable (status "${lot.status}")`,
    );
  }
  if (lot.expiryDate != null) {
    const expiry =
      lot.expiryDate instanceof Date
        ? lot.expiryDate
        : new Date(lot.expiryDate);
    if (Number.isNaN(expiry.getTime())) {
      throw new BusinessException('Inventory lot has invalid expiryDate');
    }
    if (expiry.getTime() < at.getTime()) {
      throw new BusinessException('Inventory lot is expired');
    }
  }
}

/**
 * Prefer dto lot number; else `${finishedLotNumber || orderNo}-${batchNumber}`.
 */
export function buildFinishedGoodLotNumber(
  finishedLotNumber: string | null | undefined,
  orderNo: string,
  batchNumber: string,
  dtoLot?: string | null,
): string {
  const fromDto = dtoLot?.trim();
  if (fromDto) {
    return fromDto;
  }
  const prefix = finishedLotNumber?.trim() || orderNo;
  return `${prefix}-${batchNumber}`;
}

export interface GenealogyInputLot {
  id: string;
  lotNumber: string;
  itemId: string;
  itemCode: string;
  qty: number;
  uom: string;
}

export interface GenealogyEdgeInput {
  finishedGoodLotId: string;
  batchMaterialLotId: string;
  inputLotNumber: string;
  inputItemId: string;
  inputItemCode: string;
  outputLotNumber: string;
  outputItemId: string;
  qty: number;
  uom: string;
}

/**
 * Copy batch material lot qtys 1:1 into genealogy edges (no scaling).
 */
export function scaleGenealogyQtys(
  finishedGoodLotId: string,
  outputLotNumber: string,
  outputItemId: string,
  inputLots: GenealogyInputLot[],
): GenealogyEdgeInput[] {
  return inputLots.map((input) => ({
    finishedGoodLotId,
    batchMaterialLotId: input.id,
    inputLotNumber: input.lotNumber,
    inputItemId: input.itemId,
    inputItemCode: input.itemCode,
    outputLotNumber,
    outputItemId,
    qty: Number(input.qty),
    uom: input.uom,
  }));
}
