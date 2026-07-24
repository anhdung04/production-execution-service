import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { RecipeLineEntity } from './recipe-line.entity';

@DefEntityRepository(RecipeLineEntity)
export class RecipeLineRepo extends PrimaryRepo<RecipeLineEntity> {}
