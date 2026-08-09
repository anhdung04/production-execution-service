import { Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { WorkCenterEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import { CreateWorkCenterDto, ListWorkCentersQueryDto } from './dto';
import { WorkCenterService } from './work-center.service';

@DefController('work-centers')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class WorkCenterController {
  constructor(private readonly workCenterService: WorkCenterService) {}

  @DefPost('', {
    summary: 'Create work center',
    bodyType: CreateWorkCenterDto,
  })
  @RequireScopes('organization:manage')
  create(@Body() dto: CreateWorkCenterDto): Promise<WorkCenterEntity> {
    return this.workCenterService.create(dto);
  }

  @DefGet('', { summary: 'List work centers' })
  @RequireScopes('organization:read')
  findAll(
    @Query() query: ListWorkCentersQueryDto,
  ): Promise<WorkCenterEntity[]> {
    return this.workCenterService.findAll(query);
  }
}
