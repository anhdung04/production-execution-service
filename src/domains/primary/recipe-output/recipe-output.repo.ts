import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { RecipeOutputEntity } from './recipe-output.entity';

@DefEntityRepository(RecipeOutputEntity)
export class RecipeOutputRepo extends PrimaryRepo<RecipeOutputEntity> {}
