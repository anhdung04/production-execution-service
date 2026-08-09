import { Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { SiteEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import { CreateSiteDto, ListSitesQueryDto } from './dto';
import { SiteService } from './site.service';

@DefController('sites')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class SiteController {
  constructor(private readonly siteService: SiteService) {}

  @DefPost('', { summary: 'Create site', bodyType: CreateSiteDto })
  @RequireScopes('organization:manage')
  create(@Body() dto: CreateSiteDto): Promise<SiteEntity> {
    return this.siteService.create(dto);
  }

  @DefGet('', { summary: 'List sites' })
  @RequireScopes('organization:read')
  findAll(@Query() query: ListSitesQueryDto): Promise<SiteEntity[]> {
    return this.siteService.findAll(query);
  }
}
