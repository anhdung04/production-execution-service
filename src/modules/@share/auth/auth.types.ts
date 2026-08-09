export interface AuthenticatedActor {
  type: 'CLIENT' | 'ERP' | 'SCADA' | 'SYSTEM';
  id: string;
  sourceSystem: string;
}

export interface ClientPrincipal {
  sub: string;
  scopes: string[];
  email?: string;
  role?: string;
}
