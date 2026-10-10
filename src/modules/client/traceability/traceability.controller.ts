import { Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import {
  BatchLotsResponseDto,
  TraceBackwardResponseDto,
  TraceForwardResponseDto,
} from './dto';
import { TraceabilityService } from './traceability.service';

@DefController('traceability')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class TraceabilityController {
  constructor(private readonly traceabilityService: TraceabilityService) {}

  @DefGet('lots/:lotNumber/backward', {
    summary: 'Backward lot trace — finished lot → input lots',
  })
  @RequireScopes(PERMISSION_CODES.TRACEABILITY.VIEW)
  traceBackward(
    @Param('lotNumber') lotNumber: string,
  ): Promise<TraceBackwardResponseDto> {
    return this.traceabilityService.traceBackward(lotNumber);
  }

  @DefGet('lots/:lotNumber/forward', {
    summary: 'Forward lot trace — input lot → finished goods',
  })
  @RequireScopes(PERMISSION_CODES.TRACEABILITY.VIEW)
  traceForward(
    @Param('lotNumber') lotNumber: string,
  ): Promise<TraceForwardResponseDto> {
    return this.traceabilityService.traceForward(lotNumber);
  }

  @DefGet('batches/:batchId/lots', {
    summary: 'List input and finished-good lots for a batch',
  })
  @RequireScopes(PERMISSION_CODES.TRACEABILITY.VIEW)
  getBatchLots(
    @Param('batchId') batchId: string,
  ): Promise<BatchLotsResponseDto> {
    return this.traceabilityService.getBatchLots(batchId);
  }
}
