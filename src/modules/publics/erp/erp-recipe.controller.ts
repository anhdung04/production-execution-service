import { Body, UseGuards } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import { ErpTokenGuard } from '~/modules/@share/auth';
import {
  ErpPushRecipeDto,
  ErpPushRecipeResponseDto,
} from './dto/erp-recipe.dto';
import { ErpRecipeService } from './erp-recipe.service';

@DefController('erp/recipes')
@UseGuards(ErpTokenGuard)
@ApiHeader({ name: 'x-erp-token', required: true })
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
