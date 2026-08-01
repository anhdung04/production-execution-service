import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { BatchEntity } from './batch.entity';

@DefEntityRepository(BatchEntity)
export class BatchRepo extends PrimaryRepo<BatchEntity> {}
