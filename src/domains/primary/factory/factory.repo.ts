import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { FactoryEntity } from './factory.entity';

@DefEntityRepository(FactoryEntity)
export class FactoryRepo extends PrimaryRepo<FactoryEntity> {}
