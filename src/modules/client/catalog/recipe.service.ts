import { Injectable } from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { RecipeEntity, RecipeRepo } from '~/domains/primary';

@Injectable()
export class RecipeService {
  constructor(
    @InjectRepo(RecipeRepo) private readonly recipeRepo: RecipeRepo,
  ) {}

  async findAll(): Promise<RecipeEntity[]> {
    return this.recipeRepo.find({
      relations: ['outputItem'],
      order: { code: 'ASC', version: 'DESC' },
    });
  }

  async findById(id: string): Promise<RecipeEntity> {
    const recipe = await this.recipeRepo.findOne({
      where: { id },
      relations: [
        'outputItem',
        'lines',
        'lines.componentItem',
      ],
      order: {
        lines: { lineNo: 'ASC' },
      },
    });
    if (!recipe) {
      throw new BusinessException(`Recipe "${id}" not found`);
    }
    return recipe;
  }
}
