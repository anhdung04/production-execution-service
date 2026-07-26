import { Param } from '@nestjs/common';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import { ItemService } from './item.service';

@DefController('items')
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
