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
import { InventoryLotService } from '~/modules/client/material-prep/inventory-lot.service';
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
    const inventoryLotService = app.get(InventoryLotService);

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

    const itemIdByCode = new Map(
      itemResult.results.map((r) => [r.code, r.id]),
    );
    const sampleLots: Array<{
      code: string;
      lotNumber: string;
      qtyOnHand: number;
      uom: string;
    }> = [
      {
        code: 'RM-FLOUR',
        lotNumber: 'LOT-FLOUR-001',
        qtyOnHand: 100000,
        uom: 'G',
      },
      {
        code: 'RM-WATER',
        lotNumber: 'LOT-WATER-001',
        qtyOnHand: 50000,
        uom: 'ML',
      },
    ];
    for (const sample of sampleLots) {
      const itemId = itemIdByCode.get(sample.code);
      if (!itemId) {
        continue;
      }
      try {
        await inventoryLotService.create({
          itemId,
          lotNumber: sample.lotNumber,
          qtyOnHand: sample.qtyOnHand,
          uom: sample.uom,
        });
        logger.log(
          `Inventory lot ${sample.lotNumber} created for ${sample.code}`,
        );
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        if (message.includes('already exists')) {
          logger.log(
            `Inventory lot ${sample.lotNumber} already exists for ${sample.code} — skip`,
          );
        } else {
          throw err;
        }
      }
    }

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
      'S14 tip: RAW items are lotControlled=true; sample lots LOT-FLOUR-001 / LOT-WATER-001 ' +
        'are seeded for allocate/issue and SCADA consume. Trace via GET /api/client/traceability/... ' +
        '(scope traceability:read).',
    );
  } finally {
    await app.close();
  }
}

seed().catch((err) => {
  logger.error('Demo master data seed failed', err?.stack ?? err);
  process.exit(1);
});
