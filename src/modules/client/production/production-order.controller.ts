import { Body } from '@nestjs/common';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import {
  CreateProductionOrderDto,
  CreateProductionOrderResponseDto,
} from './dto/create-production-order.dto';
import { ProductionOrderService } from './production-order.service';

@DefController('production-orders')
export class ProductionOrderController {
  constructor(
    private readonly productionOrderService: ProductionOrderService,
  ) {}

  @DefPost('', {
    summary: 'Create production order (DRAFT header only)',
    bodyType: CreateProductionOrderDto,
  })
  async create(
    @Body() dto: CreateProductionOrderDto,
  ): Promise<CreateProductionOrderResponseDto> {
    return this.productionOrderService.create(dto);
  }
}
