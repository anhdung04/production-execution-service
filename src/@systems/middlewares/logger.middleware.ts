import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { KEY_HEADER } from '~/common/constants';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const startedAt = Date.now();
    const correlationId = String(
      res.getHeader(KEY_HEADER.CORRELATION_ID) ?? '',
    );
    res.on('finish', () => {
      this.logger.log(
        `${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms correlationId=${correlationId}`,
      );
    });
    next();
  }
}
