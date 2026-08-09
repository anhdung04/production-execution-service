import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ClientPrincipal } from './auth.types';

const REQUIRED_SCOPES = 'required_scopes';

export const RequireScopes = (...scopes: string[]) =>
  SetMetadata(REQUIRED_SCOPES, scopes);

@Injectable()
export class ScopesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      REQUIRED_SCOPES,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const principal = request.user as ClientPrincipal | undefined;
    if (
      !principal ||
      !required.every((scope) => principal.scopes.includes(scope))
    ) {
      throw new ForbiddenException(
        `Required scope(s): ${required.join(', ')}`,
      );
    }
    return true;
  }
}
