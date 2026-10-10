import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { PermissionCode, PERMISSION_CODES } from '~/common/enums/permission.config';
import { ClientPrincipal } from './auth.types';

export { PermissionCode, PERMISSION_CODES };

const REQUIRED_SCOPES = 'required_scopes';

/**
 * Decorator khai báo scopes / permissions bắt buộc để truy cập endpoint
 */
export const RequireScopes = (...scopes: (PermissionCode | string)[]) =>
  SetMetadata(REQUIRED_SCOPES, scopes);

/**
 * Alias tương thích chuẩn ape_wms_api
 */
export const RequirePermissions = (...permissions: (PermissionCode | string)[]) =>
  SetMetadata(REQUIRED_SCOPES, permissions);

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
