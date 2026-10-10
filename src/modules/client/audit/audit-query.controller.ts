import { Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import { AuditQueryService } from './audit-query.service';
import { ListAuditEventsQueryDto } from './dto/audit.dto';

@DefController('audit/events')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class AuditQueryController {
  constructor(private readonly auditQueryService: AuditQueryService) {}

  @DefGet('', { summary: 'Search audit events' })
  @RequireScopes(PERMISSION_CODES.AUDIT.VIEW)
  list(@Query() query: ListAuditEventsQueryDto) {
    return this.auditQueryService.list(query);
  }
}
