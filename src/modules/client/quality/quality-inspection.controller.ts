import { Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import {
  FinishedGoodLotEntity,
  NonConformanceEntity,
  QualityHoldEntity,
  QualityInspectionEntity,
} from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import {
  CompleteQualityInspectionDto,
  CreateNonConformanceDto,
  DispositionNonConformanceDto,
  ReleaseFinishedGoodDto,
  ReleaseQualityHoldDto,
  RequestDeviationApprovalDto,
  StartQualityInspectionDto,
} from './dto/quality.dto';
import { QualityInspectionService } from './quality-inspection.service';

@DefController('quality')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class QualityInspectionController {
  constructor(
    private readonly qualityInspectionService: QualityInspectionService,
  ) {}

  @DefGet('batches/:batchId/inspections', {
    summary: 'List inspections for batch',
  })
  @RequireScopes('quality:manage')
  listByBatch(
    @Param('batchId') batchId: string,
  ): Promise<QualityInspectionEntity[]> {
    return this.qualityInspectionService.listByBatch(batchId);
  }

  @DefPost('batches/:batchId/inspections', {
    summary: 'Start QC inspection for COMPLETED batch',
    bodyType: StartQualityInspectionDto,
  })
  @RequireScopes('quality:manage')
  startInspection(
    @Param('batchId') batchId: string,
    @Body() dto: StartQualityInspectionDto,
  ): Promise<QualityInspectionEntity> {
    return this.qualityInspectionService.startInspection(batchId, dto ?? {});
  }

  @DefGet('inspections/:id', { summary: 'Get inspection detail' })
  @RequireScopes('quality:manage')
  getInspection(
    @Param('id') id: string,
  ): Promise<QualityInspectionEntity> {
    return this.qualityInspectionService.getInspection(id);
  }

  @DefPost('inspections/:id/complete', {
    summary: 'Complete inspection and derive batch QC result',
    bodyType: CompleteQualityInspectionDto,
  })
  @RequireScopes('quality:manage')
  completeInspection(
    @Param('id') id: string,
    @Body() dto: CompleteQualityInspectionDto,
  ): Promise<QualityInspectionEntity> {
    return this.qualityInspectionService.completeInspection(id, dto ?? {});
  }

  @DefPost('batches/:batchId/release', {
    summary: 'Release finished good lot after QC pass',
    bodyType: ReleaseFinishedGoodDto,
  })
  @RequireScopes('quality:manage')
  releaseFinishedGood(
    @Param('batchId') batchId: string,
    @Body() dto: ReleaseFinishedGoodDto,
  ): Promise<FinishedGoodLotEntity> {
    return this.qualityInspectionService.releaseFinishedGood(batchId, dto ?? {});
  }

  @DefPost('non-conformances', {
    summary: 'Create non-conformance record',
    bodyType: CreateNonConformanceDto,
  })
  @RequireScopes('quality:manage')
  createNonConformance(
    @Body() dto: CreateNonConformanceDto,
  ): Promise<NonConformanceEntity> {
    return this.qualityInspectionService.createNonConformance(dto);
  }

  @DefPost('non-conformances/:id/request-deviation', {
    summary: 'Request supervisor approval for DEVIATION disposition',
    bodyType: RequestDeviationApprovalDto,
  })
  @RequireScopes('quality:manage')
  requestDeviationApproval(
    @Param('id') id: string,
    @Body() dto: RequestDeviationApprovalDto,
  ) {
    return this.qualityInspectionService.requestDeviationApproval(
      id,
      dto?.note,
    );
  }

  @DefPost('non-conformances/:id/disposition', {
    summary: 'Approve SCRAP / REWORK / DEVIATION disposition',
    bodyType: DispositionNonConformanceDto,
  })
  @RequireScopes('quality:approve')
  dispositionNonConformance(
    @Param('id') id: string,
    @Body() dto: DispositionNonConformanceDto,
  ): Promise<NonConformanceEntity> {
    return this.qualityInspectionService.dispositionNonConformance(id, dto);
  }

  @DefPost('holds/:id/release', {
    summary: 'Release active quality hold after QC pass',
    bodyType: ReleaseQualityHoldDto,
  })
  @RequireScopes('quality:manage')
  releaseHold(
    @Param('id') id: string,
    @Body() dto: ReleaseQualityHoldDto,
  ): Promise<QualityHoldEntity> {
    return this.qualityInspectionService.releaseHold(id, dto ?? {});
  }
}
