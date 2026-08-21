import { Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefGet, DefPost } from 'ape-nestjs-typeorm3-kit';
import { ResourceEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import { CreateResourceDto, ListResourcesQueryDto } from './recipe.dto';
import { ResourceService } from './resource.service';

@DefController('resources')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class ResourceController {
  constructor(private readonly resourceService: ResourceService) {}

  @DefPost('', { summary: 'Create resource', bodyType: CreateResourceDto })
  @RequireScopes('recipe:manage')
  create(@Body() dto: CreateResourceDto): Promise<ResourceEntity> {
    return this.resourceService.create(dto);
  }

  @DefGet('', { summary: 'List resources' })
  @RequireScopes('recipe:read')
  findAll(
    @Query() query: ListResourcesQueryDto,
  ): Promise<ResourceEntity[]> {
    return this.resourceService.findAll(query);
  }
}
