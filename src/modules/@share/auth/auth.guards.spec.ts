import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { createHmac } from 'crypto';
import { Request } from 'express';
import { ClientAuthGuard } from './client-auth.guard';
import { ClientPrincipal } from './auth.types';
import { ErpTokenGuard } from './erp-token.guard';
import { ScadaSignatureGuard } from './scada-signature.guard';
import { ScopesGuard } from './scopes.guard';

function createContext(request: Partial<Request>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getHandler: () => function handler() {},
    getClass: () => class Controller {},
  } as unknown as ExecutionContext;
}

function setBooleanEnvDefaults(): void {
  const env = process.env as Record<string, string | undefined>;
  env.DB_PRIMARY_SYNCHRONIZE = 'false';
  env.DB_PRIMARY_SSL = 'false';
  env.DB_PRIMARY_SSL_REJECT_UNAUTHORIZED = 'false';
  env.SQS_ENABLED = 'false';
}

describe('P0-D authentication guards', () => {
  beforeEach(() => {
    setBooleanEnvDefaults();
  });

  it('accepts a valid client JWT and normalizes scopes', async () => {
    const jwtService = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'operator-1',
        scope: 'outbox:read outbox:manage',
      }),
    } as unknown as JwtService;
    const request = {
      headers: { authorization: 'Bearer signed-token' },
    } as Partial<Request>;

    await expect(
      new ClientAuthGuard(jwtService).canActivate(createContext(request)),
    ).resolves.toBe(true);
    expect(request.user).toEqual({
      sub: 'operator-1',
      scopes: ['outbox:read', 'outbox:manage'],
    });
  });

  it('merges role-based scopes when JWT carries role claim', async () => {
    const jwtService = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'supervisor-1',
        role: 'MES_SUPERVISOR',
      }),
    } as unknown as JwtService;
    const request = {
      headers: { authorization: 'Bearer signed-token' },
    } as Partial<Request>;

    await expect(
      new ClientAuthGuard(jwtService).canActivate(createContext(request)),
    ).resolves.toBe(true);
    const principal = request.user as ClientPrincipal;
    expect(principal.scopes).toContain('material:approve');
    expect(principal.scopes).toContain('audit:read');
  });

  it('rejects a JWT without subject', async () => {
    const jwtService = {
      verifyAsync: jest.fn().mockResolvedValue({ scope: 'outbox:read' }),
    } as unknown as JwtService;
    const request = {
      headers: { authorization: 'Bearer signed-token' },
    } as Partial<Request>;

    await expect(
      new ClientAuthGuard(jwtService).canActivate(createContext(request)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('requires configured scopes for privileged operations', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['outbox:manage']),
    } as unknown as Reflector;
    const request = {
      user: { sub: 'operator-1', scopes: ['outbox:read'] },
    } as Partial<Request>;

    expect(() =>
      new ScopesGuard(reflector).canActivate(createContext(request)),
    ).toThrow(ForbiddenException);
  });

  it('accepts the dedicated ERP token', () => {
    process.env.ERP_API_TOKEN = 'erp-secret';
    const request = {
      header: (name: string) =>
        name === 'x-erp-token' ? 'erp-secret' : undefined,
    } as Partial<Request>;

    expect(
      new ErpTokenGuard().canActivate(createContext(request)),
    ).toBe(true);
  });

  it('verifies a fresh SCADA raw-body HMAC', () => {
    process.env.SCADA_WEBHOOK_SECRET = 'scada-secret';
    (
      process.env as Record<string, string | undefined>
    ).SCADA_WEBHOOK_MAX_SKEW_MS = '300000';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const rawBody = Buffer.from('{"externalId":"evt-1"}');
    const signature = createHmac('sha256', 'scada-secret')
      .update(`${timestamp}.`)
      .update(rawBody)
      .digest('hex');
    const headers: Record<string, string> = {
      'x-scada-timestamp': timestamp,
      'x-scada-signature': signature,
    };
    const request = {
      rawBody,
      header: (name: string) => headers[name],
    } as unknown as Partial<Request>;

    expect(
      new ScadaSignatureGuard().canActivate(createContext(request)),
    ).toBe(true);
  });
});
