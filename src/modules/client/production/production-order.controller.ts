import { Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefPatch,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { ProductionOrderEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import { AssignProductionOrderDto } from './dto/assign-production-order.dto';
import {
  CreateProductionOrderDto,
  CreateProductionOrderResponseDto,
} from './dto/create-production-order.dto';
import { ReleaseProductionOrderResponseDto } from './dto/release-production-order.dto';
import { ProductionOrderService } from './production-order.service';

@DefController('production-orders')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class ProductionOrderController {
  constructor(
    private readonly productionOrderService: ProductionOrderService,
  ) {}

  @DefPost('', {
    summary: 'Create production order (DRAFT + materials + batches)',
    bodyType: CreateProductionOrderDto,
  })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  async create(
    @Body() dto: CreateProductionOrderDto,
  ): Promise<CreateProductionOrderResponseDto> {
    return this.productionOrderService.create(dto);
  }

  @DefPatch(':id/assignment', {
    summary: 'Assign organization hierarchy to a DRAFT production order',
    bodyType: AssignProductionOrderDto,
  })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  assignOrganization(
    @Param('id') id: string,
    @Body() dto: AssignProductionOrderDto,
  ): Promise<ProductionOrderEntity> {
    return this.productionOrderService.assignOrganization(id, dto);
  }

  @DefPost(':id/release', {
    summary: 'Release production order (DRAFT → RELEASED + outbox event)',
  })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.MANAGE)
  async release(
    @Param('id') id: string,
  ): Promise<ReleaseProductionOrderResponseDto> {
    return this.productionOrderService.release(id);
  }
}
