import { Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefPatch } from 'ape-nestjs-typeorm3-kit';
import { ProductionScheduleEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import { ScheduleBatchDto } from './dto';
import { SchedulingService } from './scheduling.service';

@DefController('batches')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class BatchScheduleController {
  constructor(private readonly schedulingService: SchedulingService) {}

  @DefPatch(':id/assign', {
    summary: 'Create or reschedule a batch',
    bodyType: ScheduleBatchDto,
  })
  @RequireScopes(PERMISSION_CODES.SCHEDULE.MANAGE)
  assign(
    @Param('id') id: string,
    @Body() dto: ScheduleBatchDto,
  ): Promise<ProductionScheduleEntity> {
    return this.schedulingService.assign(id, dto);
  }
}
