import { Injectable } from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { ItemEntity, ItemRepo } from '~/domains/primary';

@Injectable()
export class ItemService {
  constructor(@InjectRepo(ItemRepo) private readonly itemRepo: ItemRepo) {}

  async findAll(): Promise<ItemEntity[]> {
    return this.itemRepo.find({
      relations: ['uomConversions'],
      order: { code: 'ASC' },
    });
  }

  async findById(id: string): Promise<ItemEntity> {
    const item = await this.itemRepo.findOne({
      where: { id },
      relations: ['uomConversions'],
    });
    if (!item) {
      throw new BusinessException(`Item "${id}" not found`);
    }
    return item;
  }
}
