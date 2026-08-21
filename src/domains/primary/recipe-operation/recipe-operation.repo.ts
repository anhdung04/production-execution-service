import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { RecipeOperationEntity } from './recipe-operation.entity';

@DefEntityRepository(RecipeOperationEntity)
export class RecipeOperationRepo extends PrimaryRepo<RecipeOperationEntity> {}
