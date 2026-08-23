import { Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import { AuditQueryService } from './audit-query.service';
import { ListAuditEventsQueryDto } from './dto/audit.dto';

@DefController('audit/events')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class AuditQueryController {
  constructor(private readonly auditQueryService: AuditQueryService) {}

  @DefGet('', { summary: 'Search audit events' })
  @RequireScopes('audit:read')
  list(@Query() query: ListAuditEventsQueryDto) {
    return this.auditQueryService.list(query);
  }
}
