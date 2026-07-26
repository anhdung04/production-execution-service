import { Body } from '@nestjs/common';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import {
  ErpPushRecipeDto,
  ErpPushRecipeResponseDto,
} from './dto/erp-recipe.dto';
import { ErpRecipeService } from './erp-recipe.service';

@DefController('erp/recipes')
export class ErpRecipeController {
  constructor(private readonly erpRecipeService: ErpRecipeService) {}

  @DefPost('', {
    summary: 'ERP create recipe with lines (no version upsert)',
    bodyType: ErpPushRecipeDto,
  })
  async pushRecipe(
    @Body() dto: ErpPushRecipeDto,
  ): Promise<ErpPushRecipeResponseDto> {
    return this.erpRecipeService.pushRecipe(dto);
  }
}
