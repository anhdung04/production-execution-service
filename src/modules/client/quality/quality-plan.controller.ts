import { Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { QualityPlanEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import {
  AddQualityPlanCharacteristicsDto,
  CreateQualityPlanDto,
} from './dto/quality.dto';
import { QualityPlanService } from './quality-plan.service';

@DefController('quality/plans')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class QualityPlanController {
  constructor(private readonly qualityPlanService: QualityPlanService) {}

  @DefGet(':id', { summary: 'Get quality plan with characteristics' })
  @RequireScopes(PERMISSION_CODES.QUALITY.MANAGE)
  getById(@Param('id') id: string): Promise<QualityPlanEntity> {
    return this.qualityPlanService.getById(id);
  }

  @DefPost('', {
    summary: 'Create quality plan',
    bodyType: CreateQualityPlanDto,
  })
  @RequireScopes(PERMISSION_CODES.QUALITY.MANAGE)
  create(@Body() dto: CreateQualityPlanDto): Promise<QualityPlanEntity> {
    return this.qualityPlanService.create(dto);
  }

  @DefPost(':id/characteristics', {
    summary: 'Add characteristics to DRAFT plan',
    bodyType: AddQualityPlanCharacteristicsDto,
  })
  @RequireScopes(PERMISSION_CODES.QUALITY.MANAGE)
  addCharacteristics(
    @Param('id') id: string,
    @Body() dto: AddQualityPlanCharacteristicsDto,
  ): Promise<QualityPlanEntity> {
    return this.qualityPlanService.addCharacteristics(id, dto);
  }

  @DefPost(':id/activate', { summary: 'Activate quality plan for item' })
  @RequireScopes(PERMISSION_CODES.QUALITY.MANAGE)
  activate(@Param('id') id: string): Promise<QualityPlanEntity> {
    return this.qualityPlanService.activate(id);
  }
}
