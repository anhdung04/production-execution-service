import { Body, UseGuards } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import { ErpTokenGuard } from '~/modules/@share/auth';
import {
  ErpPushItemsDto,
  ErpPushItemsResponseDto,
} from './dto/erp-item.dto';
import { ErpItemService } from './erp-item.service';

@DefController('erp/items')
@UseGuards(ErpTokenGuard)
@ApiHeader({ name: 'x-erp-token', required: true })
export class ErpItemController {
  constructor(private readonly erpItemService: ErpItemService) {}

  @DefPost('', {
    summary: 'ERP batch upsert items (with optional UoM conversions)',
    bodyType: ErpPushItemsDto,
  })
  async pushItems(
    @Body() dto: ErpPushItemsDto,
  ): Promise<ErpPushItemsResponseDto> {
    return this.erpItemService.pushItems(dto);
  }
}
