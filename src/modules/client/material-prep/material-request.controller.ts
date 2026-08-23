import { Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { MaterialRequestEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import {
  AllocateMaterialRequestDto,
  CreateMaterialRequestFromOrderDto,
  IssueMaterialRequestDto,
  ListMaterialRequestsQueryDto,
  ReturnMaterialRequestDto,
} from './dto';
import { MaterialRequestService } from './material-request.service';

@DefController('material-requests')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class MaterialRequestController {
  constructor(
    private readonly materialRequestService: MaterialRequestService,
  ) {}

  @DefPost('from-order/:orderId', {
    summary: 'Create DRAFT material request from production order ING lines',
    bodyType: CreateMaterialRequestFromOrderDto,
  })
  @RequireScopes('material:manage')
  createFromOrder(
    @Param('orderId') orderId: string,
    @Body() dto: CreateMaterialRequestFromOrderDto,
  ): Promise<MaterialRequestEntity> {
    return this.materialRequestService.createFromOrder(orderId, dto ?? {});
  }

  @DefGet('', { summary: 'List material requests by production order' })
  @RequireScopes('material:read')
  findByProductionOrder(
    @Query() query: ListMaterialRequestsQueryDto,
  ): Promise<MaterialRequestEntity[]> {
    return this.materialRequestService.findByProductionOrder(
      query.productionOrderId,
    );
  }

  @DefGet(':id', { summary: 'Get material request detail' })
  @RequireScopes('material:read')
  findById(@Param('id') id: string): Promise<MaterialRequestEntity> {
    return this.materialRequestService.findById(id);
  }

  @DefPost(':id/submit', { summary: 'Submit material request (DRAFT → SUBMITTED)' })
  @RequireScopes('material:manage')
  submit(@Param('id') id: string): Promise<MaterialRequestEntity> {
    return this.materialRequestService.submit(id);
  }

  @DefPost(':id/approve', {
    summary: 'Approve material request (SUBMITTED → APPROVED)',
  })
  @RequireScopes('material:approve')
  approve(@Param('id') id: string): Promise<MaterialRequestEntity> {
    return this.materialRequestService.approve(id);
  }

  @DefPost(':id/cancel', {
    summary: 'Cancel material request (DRAFT|SUBMITTED → CANCELLED)',
  })
  @RequireScopes('material:manage')
  cancel(@Param('id') id: string): Promise<MaterialRequestEntity> {
    return this.materialRequestService.cancel(id);
  }

  @DefPost(':id/allocate', {
    summary: 'Allocate inventory lots to approved request lines',
    bodyType: AllocateMaterialRequestDto,
  })
  @RequireScopes('material:manage')
  allocate(
    @Param('id') id: string,
    @Body() dto: AllocateMaterialRequestDto,
  ): Promise<MaterialRequestEntity> {
    return this.materialRequestService.allocate(id, dto);
  }

  @DefPost(':id/issue', {
    summary: 'Issue reserved allocations to production',
    bodyType: IssueMaterialRequestDto,
  })
  @RequireScopes('material:manage')
  issue(
    @Param('id') id: string,
    @Body() dto: IssueMaterialRequestDto,
  ): Promise<MaterialRequestEntity> {
    return this.materialRequestService.issue(id, dto ?? {});
  }

  @DefPost(':id/return', {
    summary: 'Return issued material to inventory',
    bodyType: ReturnMaterialRequestDto,
  })
  @RequireScopes('material:manage')
  returnQty(
    @Param('id') id: string,
    @Body() dto: ReturnMaterialRequestDto,
  ): Promise<MaterialRequestEntity> {
    return this.materialRequestService.returnQty(id, dto);
  }

  @DefPost(':id/close', {
    summary: 'Close approved material request (no RESERVED left)',
  })
  @RequireScopes('material:manage')
  close(@Param('id') id: string): Promise<MaterialRequestEntity> {
    return this.materialRequestService.close(id);
  }
}
