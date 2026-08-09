import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { RequestContext } from '~/@core/context';
import { ClsHook } from '~/@core/context/cls-hook';
import { KEY_HEADER } from '~/common/constants';

const CORRELATION_ID_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/;

@Injectable()
export class ContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    try {
      const requestedId = req.header(KEY_HEADER.CORRELATION_ID);
      const correlationId =
        requestedId && CORRELATION_ID_PATTERN.test(requestedId)
          ? requestedId
          : randomUUID();
      res.setHeader(KEY_HEADER.CORRELATION_ID, correlationId);

      const requestContext = new RequestContext(req, res, correlationId);
      ClsHook.run(() => {
        ClsHook.set(RequestContext.name, requestContext);
        next();
      });
    } catch (error) {
      next();
    }
  }
}
