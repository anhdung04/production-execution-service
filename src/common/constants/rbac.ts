/**
 * Built-in MES roles mapped to OAuth-style scopes.
 * JWT may carry explicit scopes and/or a single `role` claim.
 */
export const MES_ROLES = {
  OPERATOR: 'MES_OPERATOR',
  SUPERVISOR: 'MES_SUPERVISOR',
  QUALITY: 'MES_QUALITY',
  ADMIN: 'MES_ADMIN',
} as const;

export type MesRole = (typeof MES_ROLES)[keyof typeof MES_ROLES];

export const ROLE_SCOPES: Record<MesRole, readonly string[]> = {
  [MES_ROLES.OPERATOR]: [
    'production:read',
    'material:read',
    'material:manage',
    'schedule:read',
    'traceability:read',
  ],
  [MES_ROLES.SUPERVISOR]: [
    'production:read',
    'production:manage',
    'material:read',
    'material:manage',
    'material:approve',
    'schedule:read',
    'schedule:manage',
    'traceability:read',
    'approval:read',
    'approval:decide',
    'audit:read',
  ],
  [MES_ROLES.QUALITY]: [
    'production:read',
    'quality:read',
    'quality:manage',
    'quality:approve',
    'traceability:read',
    'approval:read',
    'approval:decide',
    'audit:read',
  ],
  [MES_ROLES.ADMIN]: [
    'production:read',
    'production:manage',
    'material:read',
    'material:manage',
    'material:approve',
    'recipe:read',
    'recipe:manage',
    'recipe:approve',
    'quality:read',
    'quality:manage',
    'quality:approve',
    'organization:read',
    'organization:manage',
    'schedule:read',
    'schedule:manage',
    'traceability:read',
    'outbox:read',
    'outbox:manage',
    'approval:read',
    'approval:decide',
    'audit:read',
    'mock-scada:manage',
  ],
};

export function resolveScopesFromRole(role?: string | null): string[] {
  if (!role) {
    return [];
  }
  const scopes = ROLE_SCOPES[role as MesRole];
  return scopes ? [...scopes] : [];
}

export function mergePrincipalScopes(
  explicitScopes: string[],
  role?: string | null,
): string[] {
  const merged = new Set<string>(explicitScopes);
  for (const scope of resolveScopesFromRole(role)) {
    merged.add(scope);
  }
  return [...merged];
}

export function isKnownRole(role: string): role is MesRole {
  return Object.values(MES_ROLES).includes(role as MesRole);
}
