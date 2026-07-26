import { Body } from '@nestjs/common';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import {
  ErpPushItemsDto,
  ErpPushItemsResponseDto,
} from './dto/erp-item.dto';
import { ErpItemService } from './erp-item.service';

@DefController('erp/items')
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
