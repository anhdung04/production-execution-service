import { NSRecipe } from '~/common/enums';

const transitions: Record<NSRecipe.EStatus, NSRecipe.EStatus[]> = {
  [NSRecipe.EStatus.DRAFT]: [NSRecipe.EStatus.APPROVED],
  [NSRecipe.EStatus.APPROVED]: [NSRecipe.EStatus.ACTIVE],
  [NSRecipe.EStatus.ACTIVE]: [NSRecipe.EStatus.OBSOLETE],
  [NSRecipe.EStatus.OBSOLETE]: [],
};

export function canTransitionRecipe(
  from: NSRecipe.EStatus,
  to: NSRecipe.EStatus,
): boolean {
  return transitions[from].includes(to);
}

export function assertRecipeTransition(
  from: NSRecipe.EStatus,
  to: NSRecipe.EStatus,
): void {
  if (!canTransitionRecipe(from, to)) {
    throw new Error(`Recipe cannot transition from ${from} to ${to}`);
  }
}

export function validateEffectiveDates(
  effectiveFrom?: Date | string | null,
  effectiveTo?: Date | string | null,
): void {
  if (!effectiveFrom || !effectiveTo) {
    return;
  }
  if (new Date(effectiveFrom).getTime() >= new Date(effectiveTo).getTime()) {
    throw new Error('effectiveFrom must be earlier than effectiveTo');
  }
}
