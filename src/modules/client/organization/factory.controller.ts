import { Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { FactoryEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import { CreateFactoryDto, ListFactoriesQueryDto } from './dto';
import { FactoryService } from './factory.service';

@DefController('factories')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class FactoryController {
  constructor(private readonly factoryService: FactoryService) {}

  @DefPost('', { summary: 'Create factory', bodyType: CreateFactoryDto })
  @RequireScopes('organization:manage')
  create(@Body() dto: CreateFactoryDto): Promise<FactoryEntity> {
    return this.factoryService.create(dto);
  }

  @DefGet('', { summary: 'List factories' })
  @RequireScopes('organization:read')
  findAll(@Query() query: ListFactoriesQueryDto): Promise<FactoryEntity[]> {
    return this.factoryService.findAll(query);
  }
}
