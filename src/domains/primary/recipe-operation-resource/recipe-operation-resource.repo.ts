import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { RecipeOperationResourceEntity } from './recipe-operation-resource.entity';

@DefEntityRepository(RecipeOperationResourceEntity)
export class RecipeOperationResourceRepo extends PrimaryRepo<RecipeOperationResourceEntity> {}
