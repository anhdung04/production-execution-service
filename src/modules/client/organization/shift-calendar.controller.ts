import { Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPut,
} from 'ape-nestjs-typeorm3-kit';
import { ShiftCalendarEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import {
  ListShiftCalendarsQueryDto,
  ShiftCalendarParamDto,
  UpsertShiftCalendarDto,
} from './dto';
import { ShiftCalendarService } from './shift-calendar.service';

@DefController('shift-calendars')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class ShiftCalendarController {
  constructor(
    private readonly shiftCalendarService: ShiftCalendarService,
  ) {}

  @DefPut(':shiftId/:workingDate', {
    summary: 'Create or replace a shift calendar date',
    bodyType: UpsertShiftCalendarDto,
  })
  @RequireScopes('organization:manage')
  upsert(
    @Param() params: ShiftCalendarParamDto,
    @Body() dto: UpsertShiftCalendarDto,
  ): Promise<ShiftCalendarEntity> {
    return this.shiftCalendarService.upsert(params, dto);
  }

  @DefGet('', { summary: 'List shift calendars' })
  @RequireScopes('organization:read')
  findAll(
    @Query() query: ListShiftCalendarsQueryDto,
  ): Promise<ShiftCalendarEntity[]> {
    return this.shiftCalendarService.findAll(query);
  }
}
