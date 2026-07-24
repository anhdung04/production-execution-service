import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { ItemEntity } from './item.entity';

@DefEntityRepository(ItemEntity)
export class ItemRepo extends PrimaryRepo<ItemEntity> {}
