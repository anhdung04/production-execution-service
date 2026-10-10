import { Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import { ProductionScheduleEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import { ProductionLineScheduleQueryDto } from './dto';
import { SchedulingService } from './scheduling.service';

@DefController('production-lines')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class ProductionLineScheduleController {
  constructor(private readonly schedulingService: SchedulingService) {}

  @DefGet(':id/schedule', { summary: 'Get a production line schedule' })
  @RequireScopes(PERMISSION_CODES.SCHEDULE.VIEW)
  findSchedule(
    @Param('id') id: string,
    @Query() query: ProductionLineScheduleQueryDto,
  ): Promise<ProductionScheduleEntity[]> {
    return this.schedulingService.findLineSchedule(id, query);
  }
}
