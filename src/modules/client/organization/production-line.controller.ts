import { Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { ProductionLineEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import {
  CreateProductionLineDto,
  ListProductionLinesQueryDto,
} from './dto';
import { ProductionLineService } from './production-line.service';

@DefController('production-lines')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class ProductionLineController {
  constructor(
    private readonly productionLineService: ProductionLineService,
  ) {}

  @DefPost('', {
    summary: 'Create production line',
    bodyType: CreateProductionLineDto,
  })
  @RequireScopes('organization:manage')
  create(@Body() dto: CreateProductionLineDto): Promise<ProductionLineEntity> {
    return this.productionLineService.create(dto);
  }

  @DefGet('', { summary: 'List production lines' })
  @RequireScopes('organization:read')
  findAll(
    @Query() query: ListProductionLinesQueryDto,
  ): Promise<ProductionLineEntity[]> {
    return this.productionLineService.findAll(query);
  }
}
