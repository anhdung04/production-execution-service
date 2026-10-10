import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { isKnownRole } from '~/common/constants/roles';
import { ClientPrincipal } from './auth.types';

const REQUIRED_ROLES = 'required_roles';

export const RequireRoles = (...roles: string[]) =>
  SetMetadata(REQUIRED_ROLES, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      REQUIRED_ROLES,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const principal = request.user as ClientPrincipal | undefined;
    const role = principal?.role;
    if (!role || !isKnownRole(role) || !required.includes(role)) {
      throw new ForbiddenException(
        `Required role(s): ${required.join(', ')}`,
      );
    }
    return true;
  }
}
