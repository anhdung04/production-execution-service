import {
  MES_ROLES,
  ROLE_SCOPES,
  resolveScopesFromRole,
  mergePrincipalScopes,
  isKnownRole,
} from './roles';

describe('Role and Scope mappings', () => {
  it('defines 4 built-in MES roles', () => {
    expect(Object.values(MES_ROLES)).toEqual([
      'MES_OPERATOR',
      'MES_SUPERVISOR',
      'MES_QUALITY',
      'MES_ADMIN',
    ]);
  });

  it('resolves correct scopes for roles', () => {
    expect(resolveScopesFromRole(MES_ROLES.OPERATOR)).toEqual(
      ROLE_SCOPES[MES_ROLES.OPERATOR],
    );
    expect(resolveScopesFromRole('UNKNOWN')).toEqual([]);
    expect(resolveScopesFromRole(null)).toEqual([]);
  });

  it('merges explicit and role-derived scopes without duplicates', () => {
    const merged = mergePrincipalScopes(
      ['custom:scope', 'production:read'],
      MES_ROLES.OPERATOR,
    );
    expect(merged).toContain('custom:scope');
    expect(merged).toContain('production:read');
    expect(merged).toContain('material:read');
    expect(new Set(merged).size).toBe(merged.length);
  });

  it('validates known roles', () => {
    expect(isKnownRole('MES_ADMIN')).toBe(true);
    expect(isKnownRole('HACKER')).toBe(false);
  });
});
