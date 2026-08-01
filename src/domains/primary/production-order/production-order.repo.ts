import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { ProductionOrderEntity } from './production-order.entity';

@DefEntityRepository(ProductionOrderEntity)
export class ProductionOrderRepo extends PrimaryRepo<ProductionOrderEntity> {}
