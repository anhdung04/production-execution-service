import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { ProductionOrderResourceEntity } from './production-order-resource.entity';

@DefEntityRepository(ProductionOrderResourceEntity)
export class ProductionOrderResourceRepo extends PrimaryRepo<ProductionOrderResourceEntity> {}
