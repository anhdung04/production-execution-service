import {
  CanActivate,
  ExecutionContext,
  Injectable,
  RawBodyRequest,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac } from 'crypto';
import { Request } from 'express';
import { configEnv } from '~/@config/env';
import { KEY_HEADER } from '~/common/constants';
import { setAuthenticatedActor } from './auth-context';
import { secureCompare } from './secure-compare';

@Injectable()
export class ScadaSignatureGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { SCADA_WEBHOOK_SECRET, SCADA_WEBHOOK_MAX_SKEW_MS } = configEnv();
    if (!SCADA_WEBHOOK_SECRET) {
      throw new ServiceUnavailableException(
        'SCADA webhook authentication is not configured',
      );
    }

    const request = context
      .switchToHttp()
      .getRequest<RawBodyRequest<Request>>();
    const timestamp = request.header(KEY_HEADER.SCADA_TIMESTAMP) ?? '';
    const suppliedSignature = (
      request.header(KEY_HEADER.SCADA_SIGNATURE) ?? ''
    ).replace(/^sha256=/, '');

    this.assertFreshTimestamp(timestamp, Number(SCADA_WEBHOOK_MAX_SKEW_MS));
    if (!request.rawBody) {
      throw new ServiceUnavailableException(
        'Raw request body is unavailable for SCADA signature verification',
      );
    }

    const expectedSignature = createHmac('sha256', SCADA_WEBHOOK_SECRET)
      .update(`${timestamp}.`)
      .update(request.rawBody)
      .digest('hex');
    if (!secureCompare(suppliedSignature, expectedSignature)) {
      throw new UnauthorizedException('Invalid SCADA webhook signature');
    }

    setAuthenticatedActor({
      type: 'SCADA',
      id: 'SCADA',
      sourceSystem: 'SCADA',
    });
    return true;
  }

  private assertFreshTimestamp(timestamp: string, configuredSkew: number): void {
    const timestampSeconds = Number(timestamp);
    const maxSkewMs =
      Number.isFinite(configuredSkew) && configuredSkew > 0
        ? configuredSkew
        : 300000;
    if (
      !Number.isFinite(timestampSeconds) ||
      Math.abs(Date.now() - timestampSeconds * 1000) > maxSkewMs
    ) {
      throw new UnauthorizedException(
        'SCADA webhook timestamp is missing, invalid, or expired',
      );
    }
  }
}
