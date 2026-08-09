import { Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { ShiftEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import { CreateShiftDto, ListShiftsQueryDto } from './dto';
import { ShiftService } from './shift.service';

@DefController('shifts')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class ShiftController {
  constructor(private readonly shiftService: ShiftService) {}

  @DefPost('', { summary: 'Create shift', bodyType: CreateShiftDto })
  @RequireScopes('organization:manage')
  create(@Body() dto: CreateShiftDto): Promise<ShiftEntity> {
    return this.shiftService.create(dto);
  }

  @DefGet('', { summary: 'List shifts' })
  @RequireScopes('organization:read')
  findAll(@Query() query: ListShiftsQueryDto): Promise<ShiftEntity[]> {
    return this.shiftService.findAll(query);
  }
}
