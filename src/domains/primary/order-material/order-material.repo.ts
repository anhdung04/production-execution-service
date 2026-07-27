import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { OrderMaterialEntity } from './order-material.entity';

@DefEntityRepository(OrderMaterialEntity)
export class OrderMaterialRepo extends PrimaryRepo<OrderMaterialEntity> {}
