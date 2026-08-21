import { NSRecipe } from '~/common/enums';
import {
  assertRecipeTransition,
  canTransitionRecipe,
} from './recipe-lifecycle.helper';

describe('recipe lifecycle transitions', () => {
  const statuses = Object.values(NSRecipe.EStatus);
  const allowed = new Set([
    'DRAFT->APPROVED',
    'APPROVED->ACTIVE',
    'ACTIVE->OBSOLETE',
  ]);

  for (const from of statuses) {
    for (const to of statuses) {
      const key = `${from}->${to}`;
      it(`${allowed.has(key) ? 'allows' : 'rejects'} ${key}`, () => {
        expect(canTransitionRecipe(from, to)).toBe(allowed.has(key));
        if (allowed.has(key)) {
          expect(() => assertRecipeTransition(from, to)).not.toThrow();
        } else {
          expect(() => assertRecipeTransition(from, to)).toThrow();
        }
      });
    }
  }
});
