import { Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import { ClientAuthGuard } from '~/modules/@share/auth';
import { RecipeService } from './recipe.service';

@DefController('recipes')
@UseGuards(ClientAuthGuard)
@ApiBearerAuth('bearer')
export class RecipeController {
  constructor(private readonly recipeService: RecipeService) {}

  @DefGet('', { summary: 'List recipes' })
  findAll() {
    return this.recipeService.findAll();
  }

  @DefGet(':id', { summary: 'Get recipe detail (with lines and item codes)' })
  findById(@Param('id') id: string) {
    return this.recipeService.findById(id);
  }
}
