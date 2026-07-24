import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { RecipeEntity } from './recipe.entity';

@DefEntityRepository(RecipeEntity)
export class RecipeRepo extends PrimaryRepo<RecipeEntity> {}
