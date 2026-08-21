import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { RecipeOperationMaterialEntity } from './recipe-operation-material.entity';

@DefEntityRepository(RecipeOperationMaterialEntity)
export class RecipeOperationMaterialRepo extends PrimaryRepo<RecipeOperationMaterialEntity> {}
