import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { mergePrincipalScopes } from '~/common/constants/roles';
import { setAuthenticatedActor, setClientPrincipal } from './auth-context';
import { ClientPrincipal } from './auth.types';

type JwtClaims = Record<string, unknown> & {
  sub?: string;
  email?: string;
  role?: string;
  scope?: string;
  scopes?: string[];
};

@Injectable()
export class ClientAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractBearerToken(request);

    try {
      const claims = await this.jwtService.verifyAsync<JwtClaims>(token);
      if (typeof claims.sub !== 'string' || claims.sub.length === 0) {
        throw new UnauthorizedException('JWT subject is required');
      }

      const explicitScopes = this.normalizeScopes(claims);
      const scopes =
        explicitScopes.length > 0
          ? explicitScopes
          : mergePrincipalScopes(
              [],
              typeof claims.role === 'string' ? claims.role : undefined,
            );

      const principal: ClientPrincipal = {
        sub: claims.sub,
        scopes,
        email: typeof claims.email === 'string' ? claims.email : undefined,
        role: typeof claims.role === 'string' ? claims.role : undefined,
      };
      request.user = principal;
      setClientPrincipal(principal);
      setAuthenticatedActor({
        type: 'CLIENT',
        id: principal.sub,
        sourceSystem: 'CLIENT',
      });
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired bearer token');
    }
  }

  private extractBearerToken(request: Request): string {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Bearer token is required');
    }
    return token;
  }

  private normalizeScopes(claims: JwtClaims): string[] {
    const scopes = new Set<string>();
    if (typeof claims.scope === 'string') {
      claims.scope
        .split(' ')
        .filter(Boolean)
        .forEach((scope) => scopes.add(scope));
    }
    if (Array.isArray(claims.scopes)) {
      claims.scopes
        .filter((scope): scope is string => typeof scope === 'string')
        .forEach((scope) => scopes.add(scope));
    }
    return [...scopes];
  }
}
