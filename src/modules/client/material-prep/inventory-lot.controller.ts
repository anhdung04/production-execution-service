import { Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { InventoryLotEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import {
  CreateInventoryLotDto,
  ListInventoryLotsQueryDto,
} from './dto';
import { InventoryLotService } from './inventory-lot.service';

@DefController('inventory-lots')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class InventoryLotController {
  constructor(private readonly inventoryLotService: InventoryLotService) {}

  @DefPost('', {
    summary: 'Create inventory lot',
    bodyType: CreateInventoryLotDto,
  })
  @RequireScopes(PERMISSION_CODES.MATERIAL.MANAGE)
  create(@Body() dto: CreateInventoryLotDto): Promise<InventoryLotEntity> {
    return this.inventoryLotService.create(dto);
  }

  @DefGet('', { summary: 'List inventory lots' })
  @RequireScopes(PERMISSION_CODES.MATERIAL.VIEW)
  findAll(
    @Query() query: ListInventoryLotsQueryDto,
  ): Promise<InventoryLotEntity[]> {
    return this.inventoryLotService.findAll(query);
  }
}
