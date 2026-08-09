import { Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import { ClientAuthGuard } from '~/modules/@share/auth';
import {
  CreateProductionOrderDto,
  CreateProductionOrderResponseDto,
} from './dto/create-production-order.dto';
import { ReleaseProductionOrderResponseDto } from './dto/release-production-order.dto';
import { ProductionOrderService } from './production-order.service';

@DefController('production-orders')
@UseGuards(ClientAuthGuard)
@ApiBearerAuth('bearer')
export class ProductionOrderController {
  constructor(
    private readonly productionOrderService: ProductionOrderService,
  ) {}

  @DefPost('', {
    summary: 'Create production order (DRAFT + materials + batches)',
    bodyType: CreateProductionOrderDto,
  })
  async create(
    @Body() dto: CreateProductionOrderDto,
  ): Promise<CreateProductionOrderResponseDto> {
    return this.productionOrderService.create(dto);
  }

  @DefPost(':id/release', {
    summary: 'Release production order (DRAFT → RELEASED + outbox event)',
  })
  async release(
    @Param('id') id: string,
  ): Promise<ReleaseProductionOrderResponseDto> {
    return this.productionOrderService.release(id);
  }
}
