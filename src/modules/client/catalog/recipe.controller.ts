import { Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
  DefPut,
} from 'ape-nestjs-typeorm3-kit';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
} from '~/modules/@share/auth';
import { CloneRecipeDto, ReplaceRecipeRoutingDto } from './recipe.dto';
import { RecipeService } from './recipe.service';

@DefController('recipes')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class RecipeController {
  constructor(private readonly recipeService: RecipeService) {}

  @DefGet('', { summary: 'List recipes' })
  @RequireScopes('recipe:read')
  findAll() {
    return this.recipeService.findAll();
  }

  @DefGet(':id', { summary: 'Get recipe detail (with lines and item codes)' })
  @RequireScopes('recipe:read')
  findById(@Param('id') id: string) {
    return this.recipeService.findById(id);
  }

  @DefPut(':id/routing', {
    summary: 'Replace complete DRAFT recipe routing',
    bodyType: ReplaceRecipeRoutingDto,
  })
  @RequireScopes('recipe:manage')
  replaceRouting(
    @Param('id') id: string,
    @Body() dto: ReplaceRecipeRoutingDto,
  ) {
    return this.recipeService.replaceRouting(id, dto);
  }

  @DefPost(':id/approve', { summary: 'Approve a DRAFT recipe' })
  @RequireScopes('recipe:approve')
  approve(@Param('id') id: string) {
    return this.recipeService.approve(id);
  }

  @DefPost(':id/activate', { summary: 'Activate an APPROVED recipe' })
  @RequireScopes('recipe:manage')
  activate(@Param('id') id: string) {
    return this.recipeService.activate(id);
  }

  @DefPost(':id/obsolete', { summary: 'Obsolete an ACTIVE recipe' })
  @RequireScopes('recipe:manage')
  obsolete(@Param('id') id: string) {
    return this.recipeService.obsolete(id);
  }

  @DefPost(':id/clone', {
    summary: 'Clone recipe as a new DRAFT version',
    bodyType: CloneRecipeDto,
  })
  @RequireScopes('recipe:manage')
  clone(@Param('id') id: string, @Body() dto: CloneRecipeDto) {
    return this.recipeService.clone(id, dto);
  }
}
