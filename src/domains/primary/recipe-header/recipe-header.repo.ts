import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { RecipeHeaderEntity } from './recipe-header.entity';

@DefEntityRepository(RecipeHeaderEntity)
export class RecipeHeaderRepo extends PrimaryRepo<RecipeHeaderEntity> {}
