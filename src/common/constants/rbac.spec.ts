import {
  MES_ROLES,
  mergePrincipalScopes,
  resolveScopesFromRole,
} from './rbac';

describe('rbac', () => {
  it('maps supervisor role to material:approve', () => {
    expect(resolveScopesFromRole(MES_ROLES.SUPERVISOR)).toContain(
      'material:approve',
    );
  });

  it('merges explicit scopes with role scopes', () => {
    expect(
      mergePrincipalScopes(['custom:scope'], MES_ROLES.OPERATOR),
    ).toEqual(expect.arrayContaining(['custom:scope', 'material:read']));
  });

  it('returns empty for unknown role', () => {
    expect(resolveScopesFromRole('UNKNOWN')).toEqual([]);
  });
});
