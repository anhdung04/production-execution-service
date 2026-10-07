import { Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import { ProductionScheduleEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import { CreateProductionScheduleDto } from './dto';
import { SchedulingService } from './scheduling.service';

@DefController('production-schedules')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class ProductionScheduleController {
  constructor(private readonly schedulingService: SchedulingService) {}

  @DefPost('', {
    summary: 'Create a confirmed production schedule',
    bodyType: CreateProductionScheduleDto,
  })
  @RequireScopes(PERMISSION_CODES.SCHEDULE.MANAGE)
  create(
    @Body() dto: CreateProductionScheduleDto,
  ): Promise<ProductionScheduleEntity> {
    return this.schedulingService.create(dto);
  }
}
