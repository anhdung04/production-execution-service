import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { configEnv } from '~/@config/env';
import { KEY_HEADER } from '~/common/constants';
import { setAuthenticatedActor } from './auth-context';
import { secureCompare } from './secure-compare';

@Injectable()
export class ErpTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { ERP_API_TOKEN } = configEnv();
    if (!ERP_API_TOKEN) {
      throw new ServiceUnavailableException(
        'ERP integration authentication is not configured',
      );
    }

    const request = context.switchToHttp().getRequest<Request>();
    const token = request.header(KEY_HEADER.ERP_TOKEN) ?? '';
    if (!secureCompare(token, ERP_API_TOKEN)) {
      throw new UnauthorizedException('Invalid ERP integration token');
    }

    setAuthenticatedActor({
      type: 'ERP',
      id: 'ERP',
      sourceSystem: 'ERP',
    });
    return true;
  }
}
