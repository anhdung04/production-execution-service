import 'reflect-metadata';
import 'extensionsjs';
import * as dotenv from 'dotenv';
dotenv.config();

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { setupTransactionContext } from 'ape-nestjs-typeorm3-kit';
import { AppModule } from '~/app.module';
import { NSItem, NSRecipe } from '~/common/enums';
import { RecipeRepo } from '~/domains/primary';
import { RecipeService } from '~/modules/client/catalog/recipe.service';
import { ErpItemService } from '~/modules/publics/erp/erp-item.service';
import { ErpRecipeService } from '~/modules/publics/erp/erp-recipe.service';

const logger = new Logger('SeedDemoMasterData');

async function seed() {
  setupTransactionContext();
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const erpItemService = app.get(ErpItemService);
    const erpRecipeService = app.get(ErpRecipeService);
    const recipeService = app.get(RecipeService);
    const recipeRepo = app.get(RecipeRepo);

    const itemResult = await erpItemService.pushItems({
      items: [
        {
          code: 'RM-FLOUR',
          name: 'Wheat Flour',
          type: NSItem.EType.RAW,
          baseUom: 'G',
          status: NSItem.EStatus.ACTIVE,
          description: 'Demo raw material — flour',
          uomConversions: [
            { fromUom: 'KG', toUom: 'G', factor: 1000 },
          ],
        },
        {
          code: 'RM-WATER',
          name: 'Water',
          type: NSItem.EType.RAW,
          baseUom: 'ML',
          status: NSItem.EStatus.ACTIVE,
          description: 'Demo raw material — water',
        },
        {
          code: 'RM-YEAST',
          name: 'Yeast',
          type: NSItem.EType.RAW,
          baseUom: 'G',
          status: NSItem.EStatus.ACTIVE,
          description: 'Demo raw material — yeast',
        },
        {
          code: 'RM-SALT',
          name: 'Salt',
          type: NSItem.EType.RAW,
          baseUom: 'G',
          status: NSItem.EStatus.ACTIVE,
          description: 'Demo raw material — salt',
        },
        {
          code: 'FG-BREAD',
          name: 'Bread Loaf',
          type: NSItem.EType.FG,
          baseUom: 'PCS',
          status: NSItem.EStatus.ACTIVE,
          description: 'Demo finished good — bread',
        },
      ],
    });

    logger.log(
      `Items upserted: ${itemResult.imported} → ${itemResult.results
        .map((r) => `${r.code}:${r.action}`)
        .join(', ')}`,
    );

    const existingRecipe = await recipeRepo.findOne({
      where: { code: 'RCP-BREAD', versionNo: 1 },
    });

    if (existingRecipe) {
      logger.log(
        `Recipe RCP-BREAD v1 already exists (id=${existingRecipe.id}) — skip`,
      );
      if (existingRecipe.status === NSRecipe.EStatus.DRAFT) {
        await recipeService.approve(existingRecipe.id!);
        await recipeService.activate(existingRecipe.id!);
        logger.log('Recipe RCP-BREAD v1 approved and activated');
      } else if (existingRecipe.status === NSRecipe.EStatus.APPROVED) {
        await recipeService.activate(existingRecipe.id!);
        logger.log('Recipe RCP-BREAD v1 activated');
      }
    } else {
      const recipeResult = await erpRecipeService.pushRecipe({
        code: 'RCP-BREAD',
        name: 'Bread Recipe',
        version: 1,
        status: NSRecipe.EStatus.DRAFT,
        outputItemCode: 'FG-BREAD',
        outputQty: 1,
        outputUom: 'PCS',
        lines: [
          {
            lineNo: 10,
            componentItemCode: 'RM-FLOUR',
            qty: 500,
            uom: 'G',
          },
          {
            lineNo: 20,
            componentItemCode: 'RM-WATER',
            qty: 300,
            uom: 'ML',
          },
          {
            lineNo: 30,
            componentItemCode: 'RM-YEAST',
            qty: 7,
            uom: 'G',
          },
          {
            lineNo: 40,
            componentItemCode: 'RM-SALT',
            qty: 10,
            uom: 'G',
          },
        ],
      });

      logger.log(
        `Recipe created: ${recipeResult.code} v${recipeResult.version} (${recipeResult.id})`,
      );
      await recipeService.approve(recipeResult.id);
      await recipeService.activate(recipeResult.id);
      logger.log('Recipe RCP-BREAD v1 approved and activated');
    }

    logger.log('Demo master data seed completed');
    logger.log(
      'S13 tip: create inventory lots via POST /api/client/inventory-lots ' +
        '(scopes material:manage) for RM-FLOUR / RM-WATER before allocate/issue.',
    );
  } finally {
    await app.close();
  }
}

seed().catch((err) => {
  logger.error('Demo master data seed failed', err?.stack ?? err);
  process.exit(1);
});
