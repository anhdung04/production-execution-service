import { Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import { ClientAuthGuard } from '~/modules/@share/auth';
import { ItemService } from './item.service';

@DefController('items')
@UseGuards(ClientAuthGuard)
@ApiBearerAuth('bearer')
export class ItemController {
  constructor(private readonly itemService: ItemService) {}

  @DefGet('', { summary: 'List items' })
  findAll() {
    return this.itemService.findAll();
  }

  @DefGet(':id', { summary: 'Get item detail (with UoM conversions)' })
  findById(@Param('id') id: string) {
    return this.itemService.findById(id);
  }
}
