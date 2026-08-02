import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { MaterialTransactionEntity } from './material-transaction.entity';

@DefEntityRepository(MaterialTransactionEntity)
export class MaterialTransactionRepo extends PrimaryRepo<MaterialTransactionEntity> {}
