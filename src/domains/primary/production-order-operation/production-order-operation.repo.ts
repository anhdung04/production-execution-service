import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { ProductionOrderOperationEntity } from './production-order-operation.entity';

@DefEntityRepository(ProductionOrderOperationEntity)
export class ProductionOrderOperationRepo extends PrimaryRepo<ProductionOrderOperationEntity> {}
