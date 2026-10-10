import 'reflect-metadata';
import 'extensionsjs';
import * as dotenv from 'dotenv';
dotenv.config();
import { setupTransactionContext } from 'ape-nestjs-typeorm3-kit';
setupTransactionContext();

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { runInTransaction } from 'typeorm-transactional';
import { AppModule } from '~/app.module';
import { NSItem, NSMaterial, NSOutbox, NSProduction, NSRecipe } from '~/common/enums';
import {
  BatchRepo,
  FactoryRepo,
  InventoryLotRepo,
  ItemRepo,
  OrderMaterialRepo,
  OutboxMessageRepo,
  ProductionLineRepo,
  ProductionOrderOperationRepo,
  ProductionOrderRepo,
  ProductionOrderResourceRepo,
  ProductionScheduleRepo,
  RecipeHeaderRepo,
  RecipeRepo,
  ResourceRepo,
  ShiftCalendarRepo,
  ShiftRepo,
  SiteRepo,
  UomConversionRepo,
  WorkCenterRepo,
} from '~/domains/primary';
import { RecipeService } from '~/modules/client/catalog/recipe.service';
import { ProductionOrderService } from '~/modules/client/production/production-order.service';
import { SchedulingService } from '~/modules/client/scheduling/scheduling.service';

function formatDateOffset(offsetDays: number = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const logger = new Logger('SeedPhase1And2');

async function seed() {
  setupTransactionContext();
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const itemRepo = app.get(ItemRepo);
    const uomConversionRepo = app.get(UomConversionRepo);
    const resourceRepo = app.get(ResourceRepo);
    const siteRepo = app.get(SiteRepo);
    const factoryRepo = app.get(FactoryRepo);
    const productionLineRepo = app.get(ProductionLineRepo);
    const workCenterRepo = app.get(WorkCenterRepo);
    const shiftRepo = app.get(ShiftRepo);
    const shiftCalendarRepo = app.get(ShiftCalendarRepo);
    const recipeRepo = app.get(RecipeRepo);
    const recipeHeaderRepo = app.get(RecipeHeaderRepo);
    const recipeService = app.get(RecipeService);
    const inventoryLotRepo = app.get(InventoryLotRepo);
    const productionOrderRepo = app.get(ProductionOrderRepo);
    const productionOrderService = app.get(ProductionOrderService);
    const schedulingService = app.get(SchedulingService);
    const batchRepo = app.get(BatchRepo);

    logger.log('================================================================');
    logger.log('🚀 BẮT ĐẦU SEED BỘ DỮ LIỆU CHUẨN CHO PHASE 1 VÀ PHASE 2');
    logger.log('================================================================');

    // 1. ITEMS & UOM CONVERSIONS
    logger.log('📦 1. Khởi tạo Danh mục Vật tư & Quy đổi ĐVT (Items & UOM)...');
    const itemsData = [
      {
        code: 'RM-FLOUR',
        name: 'Bột mì số 11 chuyên dụng làm bánh (Wheat Flour)',
        type: NSItem.EType.RAW,
        baseUom: 'KG',
        status: NSItem.EStatus.ACTIVE,
        lotControlled: true,
        conversions: [{ fromUom: 'BAG', toUom: 'KG', factor: 25 }],
      },
      {
        code: 'RM-WATER',
        name: 'Nước lọc tinh khiết RO (Pure Water)',
        type: NSItem.EType.RAW,
        baseUom: 'L',
        status: NSItem.EStatus.ACTIVE,
        lotControlled: false,
        conversions: [{ fromUom: 'DRUM', toUom: 'L', factor: 200 }],
      },
      {
        code: 'RM-YEAST',
        name: 'Men nở tươi chất lượng cao (Dry Yeast)',
        type: NSItem.EType.RAW,
        baseUom: 'KG',
        status: NSItem.EStatus.ACTIVE,
        lotControlled: true,
        conversions: [{ fromUom: 'BOX', toUom: 'KG', factor: 5 }],
      },
      {
        code: 'RM-SALT',
        name: 'Muối tinh sấy cao cấp (Refined Salt)',
        type: NSItem.EType.RAW,
        baseUom: 'KG',
        status: NSItem.EStatus.ACTIVE,
        lotControlled: true,
        conversions: [{ fromUom: 'BAG', toUom: 'KG', factor: 50 }],
      },
      {
        code: 'SEMI-DOUGH',
        name: 'Khối bột nhào đã ủ nở sơ bộ (Fermented Dough)',
        type: NSItem.EType.SEMI,
        baseUom: 'KG',
        status: NSItem.EStatus.ACTIVE,
        lotControlled: true,
        conversions: [],
      },
      {
        code: 'CON-BAG',
        name: 'Túi giấy thực phẩm đựng bánh mì (Paper Bag)',
        type: NSItem.EType.CONSUMABLE,
        baseUom: 'PCS',
        status: NSItem.EStatus.ACTIVE,
        lotControlled: false,
        conversions: [{ fromUom: 'PACK', toUom: 'PCS', factor: 100 }],
      },
      {
        code: 'FG-BREAD',
        name: 'Bánh mì Pháp Baguette truyền thống 250g (French Baguette)',
        type: NSItem.EType.FG,
        baseUom: 'PCS',
        status: NSItem.EStatus.ACTIVE,
        lotControlled: true,
        conversions: [{ fromUom: 'CRATE', toUom: 'PCS', factor: 20 }],
      },
    ];

    const itemMap = new Map<string, string>(); // code -> id

    for (const iData of itemsData) {
      let item = await itemRepo.findOne({ where: { code: iData.code } });
      if (!item) {
        item = await itemRepo.save({
          code: iData.code,
          name: iData.name,
          type: iData.type,
          baseUom: iData.baseUom,
          status: iData.status,
          lotControlled: iData.lotControlled,
        });
        logger.log(`  + Đã tạo Item: ${item.code} (${item.type})`);
      } else {
        item.name = iData.name;
        item.baseUom = iData.baseUom;
        item.lotControlled = iData.lotControlled;
        await itemRepo.save(item);
      }
      itemMap.set(item.code, item.id!);

      for (const conv of iData.conversions) {
        const existConv = await uomConversionRepo.findOne({
          where: { itemId: item.id!, fromUom: conv.fromUom, toUom: conv.toUom },
        });
        if (!existConv) {
          await uomConversionRepo.save({
            itemId: item.id!,
            fromUom: conv.fromUom,
            toUom: conv.toUom,
            factor: conv.factor,
          });
          logger.log(`    - UOM Conv: 1 ${conv.fromUom} = ${conv.factor} ${conv.toUom}`);
        }
      }
    }

    // 2. ORGANIZATION HIERARCHY (Site -> Factory -> Line -> WorkCenter -> Shift -> ShiftCalendar)
    logger.log('🏭 2. Khởi tạo Cơ cấu Tổ chức Nhà máy 6 cấp (ISA-95)...');

    // Site
    let site = await siteRepo.findOne({ where: { code: 'SITE-HCM' } });
    if (!site) {
      site = await siteRepo.save({
        code: 'SITE-HCM',
        name: 'Tổ hợp Nhà máy MES Tân Bình TP.HCM',
        timezone: 'Asia/Ho_Chi_Minh',
        isActive: true,
      });
      logger.log(`  + Đã tạo Site: ${site.code}`);
    }

    // Factory
    let factory = await factoryRepo.findOne({ where: { code: 'FAC-BAKERY', siteId: site.id! } });
    if (!factory) {
      factory = await factoryRepo.save({
        siteId: site.id!,
        code: 'FAC-BAKERY',
        name: 'Xưởng Bánh Tươi & Thực Phẩm Chế Biến',
        isActive: true,
      });
      logger.log(`  + Đã tạo Factory: ${factory.code}`);
    }

    // Production Line
    let line = await productionLineRepo.findOne({ where: { code: 'LINE-BAGUETTE-01', factoryId: factory.id! } });
    if (!line) {
      line = await productionLineRepo.save({
        factoryId: factory.id!,
        code: 'LINE-BAGUETTE-01',
        name: 'Dây chuyền Bánh mì Baguette Tự động #01',
        isActive: true,
      });
      logger.log(`  + Đã tạo Production Line: ${line.code}`);
    }

    // Work Centers
    const wcData = [
      { code: 'WC-MIX', name: 'Trung tâm Nhào & Ủ bột công nghiệp' },
      { code: 'WC-BAKE', name: 'Trung tâm Lò nướng nhiệt đối lưu' },
      { code: 'WC-PACK', name: 'Trung tâm Đóng gói & Hoàn thiện sản phẩm' },
    ];
    const wcMap = new Map<string, string>(); // code -> id
    const shiftMap = new Map<string, string>(); // 'WC-MIX:SHIFT-01' -> shiftId
    const calendarMap = new Map<string, string>(); // 'shiftId:YYYY-MM-DD' -> shiftCalendarId

    for (const wc of wcData) {
      let workCenter = await workCenterRepo.findOne({
        where: { code: wc.code, productionLineId: line.id! },
      });
      if (!workCenter) {
        workCenter = await workCenterRepo.save({
          productionLineId: line.id!,
          code: wc.code,
          name: wc.name,
          isActive: true,
        });
        logger.log(`  + Đã tạo Work Center: ${workCenter.code}`);
      }
      wcMap.set(workCenter.code, workCenter.id!);

      // Shifts for this work center
      const shiftData = [
        { code: 'SHIFT-01', name: 'Ca Sáng (06:00 - 14:00)', startTime: '06:00:00', endTime: '14:00:00', crossesMidnight: false },
        { code: 'SHIFT-02', name: 'Ca Chiều (14:00 - 22:00)', startTime: '14:00:00', endTime: '22:00:00', crossesMidnight: false },
      ];

      for (const s of shiftData) {
        let shift = await shiftRepo.findOne({
          where: { workCenterId: workCenter.id!, code: s.code },
        });
        if (!shift) {
          shift = await shiftRepo.save({
            workCenterId: workCenter.id!,
            code: s.code,
            name: s.name,
            startTime: s.startTime,
            endTime: s.endTime,
            crossesMidnight: s.crossesMidnight,
            isActive: true,
          });
          logger.log(`    - Ca làm việc: ${shift.code} (${shift.startTime} - ${shift.endTime})`);
        }
        shiftMap.set(`${wc.code}:${s.code}`, shift.id!);

        // Generate shift calendars for today and next 7 days
        for (let dayOffset = -1; dayOffset <= 7; dayOffset++) {
          const workingDate = formatDateOffset(dayOffset);
          let existCalendar = await shiftCalendarRepo.findOne({
            where: { shiftId: shift.id!, workingDate },
          });
          if (!existCalendar) {
            existCalendar = await shiftCalendarRepo.save({
              shiftId: shift.id!,
              workingDate,
              capacityMinutes: 480,
              note: `Lịch tiêu chuẩn 8 tiếng ngày ${workingDate}`,
            });
          }
          calendarMap.set(`${shift.id}:${workingDate}`, existCalendar.id!);
        }
      }
    }

    // 3. RESOURCES & EQUIPMENT
    logger.log('⚙️ 3. Khởi tạo Thiết bị & Nguồn lực (Resources)...');
    const resourcesData = [
      { code: 'EQ-MIXER-01', name: 'Máy trộn bột công nghiệp 100kg', type: NSRecipe.EResourceType.MACHINE, uom: 'KG/BATCH', workCenterCode: 'WC-MIX' },
      { code: 'EQ-PROOFER-01', name: 'Tủ ủ bột kiểm soát nhiệt ẩm', type: NSRecipe.EResourceType.MACHINE, uom: 'TRAYS', workCenterCode: 'WC-MIX' },
      { code: 'EQ-OVEN-01', name: 'Lò nướng đối lưu xoay công nghiệp', type: NSRecipe.EResourceType.MACHINE, uom: 'PCS/HR', workCenterCode: 'WC-MIX' },
      { code: 'EQ-PACKER-01', name: 'Máy đóng gói & dán nhãn tự động', type: NSRecipe.EResourceType.MACHINE, uom: 'PCS/HR', workCenterCode: 'WC-MIX' },
      { code: 'TOOL-TRAY-01', name: 'Khay nướng bánh chống dính', type: NSRecipe.EResourceType.TOOL, uom: 'PCS', workCenterCode: 'WC-MIX' },
      { code: 'LAB-BAKER-01', name: 'Thợ làm bánh trưởng ca', type: NSRecipe.EResourceType.LABOR, uom: 'HRS', workCenterCode: 'WC-MIX' },
    ];
    const resMap = new Map<string, string>();

    for (const rData of resourcesData) {
      let resource = await resourceRepo.findOne({ where: { code: rData.code } });
      const wcId = wcMap.get(rData.workCenterCode);
      if (!resource) {
        resource = await resourceRepo.save({
          code: rData.code,
          name: rData.name,
          type: rData.type,
          uom: rData.uom,
          workCenterId: wcId ?? null,
          isActive: true,
        });
        logger.log(`  + Đã tạo Resource: ${resource.code} (${resource.type})`);
      } else {
        await resourceRepo.update(resource.id!, { workCenterId: wcId ?? null });
      }
      resMap.set(resource.code, resource.id!);
    }

    // 4. RECIPES & ROUTING BOM (ACTIVE v1 & DRAFT v2)
    logger.log('📜 4. Khởi tạo Công thức & Định mức Quy trình (Recipe & Routing BOM)...');
    let header = await recipeHeaderRepo.findOne({ where: { code: 'RCP-BREAD' } });
    if (!header) {
      header = await recipeHeaderRepo.save({
        code: 'RCP-BREAD',
        name: 'Công thức & Quy trình sản xuất Bánh mì Baguette Pháp tiêu chuẩn',
        description: 'Định mức sản xuất chuẩn 500 cái bánh mì baguette 250g',
      });
      logger.log(`  + Đã tạo Recipe Header: ${header.code}`);
    }

    let recipeV1 = await recipeRepo.findOne({ where: { code: 'RCP-BREAD', versionNo: 1 } });
    if (!recipeV1) {
      recipeV1 = await recipeRepo.save({
        recipeHeaderId: header.id!,
        code: 'RCP-BREAD',
        name: 'Bánh mì Baguette Tiêu chuẩn (v1)',
        outputItemId: itemMap.get('FG-BREAD')!,
        outputQty: 500,
        outputUom: 'PCS',
        versionNo: 1,
        contentHash: 'INIT',
        status: NSRecipe.EStatus.DRAFT,
        effectiveFrom: new Date('2026-01-01T00:00:00Z'),
        effectiveTo: new Date('2030-12-31T23:59:59Z'),
      });
    }

    // Always ensure v1 has fresh, valid routing on WC-MIX
    await recipeRepo.update(recipeV1.id!, { status: NSRecipe.EStatus.DRAFT });
    await recipeService.replaceRouting(recipeV1.id!, {
      operations: [
        {
          sequenceNo: 10,
          operationCode: 'OP10-MIX',
          name: 'Nhào bột & Đánh gluten',
          workCenterId: wcMap.get('WC-MIX'),
          standardSetupMinutes: 15,
          standardRunMinutes: 30,
          materials: [
            { lineNo: 10, itemId: itemMap.get('RM-FLOUR')!, qty: 100, uom: 'KG', scrapPercent: 2, lineType: NSRecipe.EMaterialLineType.ING },
            { lineNo: 20, itemId: itemMap.get('RM-WATER')!, qty: 60, uom: 'L', scrapPercent: 0, lineType: NSRecipe.EMaterialLineType.ING },
            { lineNo: 30, itemId: itemMap.get('RM-YEAST')!, qty: 2, uom: 'KG', scrapPercent: 0, lineType: NSRecipe.EMaterialLineType.ING },
            { lineNo: 40, itemId: itemMap.get('RM-SALT')!, qty: 1.5, uom: 'KG', scrapPercent: 0, lineType: NSRecipe.EMaterialLineType.ING },
          ],
          resources: [
            { lineNo: 10, resourceId: resMap.get('EQ-MIXER-01')!, requiredQty: 1, uom: 'MACHINE', setupMinutes: 15, runMinutes: 30 },
            { lineNo: 20, resourceId: resMap.get('LAB-BAKER-01')!, requiredQty: 1, uom: 'HRS', setupMinutes: 0, runMinutes: 30 },
          ],
        },
        {
          sequenceNo: 20,
          operationCode: 'OP20-PROOF',
          name: 'Ủ bột & Lên men chậm',
          workCenterId: wcMap.get('WC-MIX'),
          standardSetupMinutes: 10,
          standardRunMinutes: 60,
          materials: [],
          resources: [
            { lineNo: 10, resourceId: resMap.get('EQ-PROOFER-01')!, requiredQty: 1, uom: 'MACHINE', setupMinutes: 10, runMinutes: 60 },
          ],
        },
        {
          sequenceNo: 30,
          operationCode: 'OP30-BAKE',
          name: 'Nướng bánh ở nhiệt độ 220°C',
          workCenterId: wcMap.get('WC-MIX'),
          standardSetupMinutes: 20,
          standardRunMinutes: 40,
          materials: [],
          resources: [
            { lineNo: 10, resourceId: resMap.get('EQ-OVEN-01')!, requiredQty: 1, uom: 'MACHINE', setupMinutes: 20, runMinutes: 40 },
            { lineNo: 20, resourceId: resMap.get('TOOL-TRAY-01')!, requiredQty: 10, uom: 'PCS', setupMinutes: 0, runMinutes: 40 },
          ],
        },
        {
          sequenceNo: 40,
          operationCode: 'OP40-PACK',
          name: 'Làm nguội & Đóng gói túi giấy',
          workCenterId: wcMap.get('WC-MIX'),
          standardSetupMinutes: 10,
          standardRunMinutes: 20,
          materials: [
            { lineNo: 50, itemId: itemMap.get('CON-BAG')!, qty: 500, uom: 'PCS', scrapPercent: 1, lineType: NSRecipe.EMaterialLineType.ING },
          ],
          resources: [
            { lineNo: 10, resourceId: resMap.get('EQ-PACKER-01')!, requiredQty: 1, uom: 'MACHINE', setupMinutes: 10, runMinutes: 20 },
          ],
        },
      ],
      outputs: [
        { lineNo: 10, itemId: itemMap.get('FG-BREAD')!, type: NSRecipe.EOutputType.PRIMARY, qty: 500, uom: 'PCS', operationCode: 'OP40-PACK' },
      ],
    });

    // Approve & Activate
    await recipeService.approve(recipeV1.id!);
    await recipeService.activate(recipeV1.id!);
    recipeV1 = (await recipeRepo.findOne({ where: { id: recipeV1.id } }))!;
    logger.log(`  + Đã tạo và KÍCH HOẠT Recipe: ${recipeV1.code} v1 (ACTIVE)`);

    // Create v2 as DRAFT for testing clone/lifecycle
    let recipeV2 = await recipeRepo.findOne({ where: { code: 'RCP-BREAD', versionNo: 2 } });
    if (!recipeV2) {
      await recipeService.clone(recipeV1.id!, { version: 2 });
      logger.log('  + Đã nhân bản Recipe: RCP-BREAD v2 (DRAFT) phục vụ test vòng đời');
    }

    // 5. INVENTORY LOTS (Seed for Warehouse / Material Prep)
    logger.log('📦 5. Khởi tạo Lô Tồn Kho Thực tế (Inventory Lots)...');
    const lotsData = [
      { itemId: itemMap.get('RM-FLOUR')!, itemCode: 'RM-FLOUR', lotNumber: 'LOT-FLOUR-2026-001', qtyOnHand: 5000, uom: 'KG', expiryDate: '2027-04-01' },
      { itemId: itemMap.get('RM-YEAST')!, itemCode: 'RM-YEAST', lotNumber: 'LOT-YEAST-2026-001', qtyOnHand: 200, uom: 'KG', expiryDate: '2026-12-31' },
      { itemId: itemMap.get('RM-SALT')!, itemCode: 'RM-SALT', lotNumber: 'LOT-SALT-2026-001', qtyOnHand: 500, uom: 'KG', expiryDate: '2028-01-01' },
      { itemId: itemMap.get('CON-BAG')!, itemCode: 'CON-BAG', lotNumber: 'LOT-BAG-2026-001', qtyOnHand: 10000, uom: 'PCS', expiryDate: null },
    ];

    for (const lot of lotsData) {
      let invLot = await inventoryLotRepo.findOne({ where: { lotNumber: lot.lotNumber } });
      if (!invLot) {
        invLot = await inventoryLotRepo.save({
          itemId: lot.itemId,
          itemCode: lot.itemCode,
          lotNumber: lot.lotNumber,
          qtyOnHand: lot.qtyOnHand,
          qtyReserved: 0,
          uom: lot.uom,
          status: NSMaterial.EInventoryLotStatus.AVAILABLE,
          expiryDate: lot.expiryDate ? new Date(lot.expiryDate) : null,
          isActive: true,
        });
        logger.log(`  + Đã tạo Lô kho: ${invLot.lotNumber} (${invLot.qtyOnHand} ${invLot.uom})`);
      }
    }

    // 6. PRODUCTION ORDERS & BATCHES
    logger.log('📋 6. Khởi tạo Lệnh sản xuất Mẫu (PO-DRAFT & PO-RELEASED)...');

    const mixWcId = wcMap.get('WC-MIX');
    const shiftMorningId = shiftMap.get('WC-MIX:SHIFT-01');
    const today = formatDateOffset(0);
    const shiftCalendarId = calendarMap.get(`${shiftMorningId}:${today}`);

    // Order 1: PO-DRAFT (1000 PCS, 2 batches, 1 batch scheduled, 1 unscheduled)
    let poDraft = await productionOrderRepo.findOne({ where: { orderNo: 'PO-DEMO-DRAFT01' } });
    if (!poDraft) {
      const created = await productionOrderService.create({
        itemCode: 'FG-BREAD',
        recipeCode: 'RCP-BREAD',
        recipeVersion: 1,
        plannedQty: 1000,
        uom: 'PCS',
        batchSize: 500,
        finishedLotNumber: 'LOT-BREAD-DEMO-001',
      });

      await productionOrderRepo.update(created.id, { orderNo: 'PO-DEMO-DRAFT01' });
      poDraft = (await productionOrderRepo.findOne({ where: { id: created.id } }))!;

      // Assign Org
      await productionOrderService.assignOrganization(poDraft.id!, {
        siteId: site.id!,
        factoryId: factory.id!,
        productionLineId: line.id!,
        workCenterId: mixWcId!,
        shiftId: shiftMorningId!,
      });

      // Schedule first batch
      const batches = await batchRepo.find({ where: { productionOrderId: poDraft.id! }, order: { batchNumber: 'ASC' } });
      if (batches.length >= 1 && shiftCalendarId) {
        await schedulingService.create({
          batchId: batches[0].id!,
          shiftCalendarId,
          plannedStartAt: `${today}T06:30:00.000Z`,
          plannedEndAt: `${today}T09:30:00.000Z`,
        });
      }

      logger.log(`  + Đã tạo Lệnh sản xuất DRAFT: ${poDraft.orderNo} (2 Batches, 1 đã xếp lịch, 1 chưa xếp lịch để test trên UI)`);
    }

    // Order 2: PO-RELEASED (500 PCS, 1 batch, scheduled & released)
    let poReleased = await productionOrderRepo.findOne({ where: { orderNo: 'PO-DEMO-RELEASED01' } });
    if (!poReleased) {
      const created = await productionOrderService.create({
        itemCode: 'FG-BREAD',
        recipeCode: 'RCP-BREAD',
        recipeVersion: 1,
        plannedQty: 500,
        uom: 'PCS',
        batchSize: 500,
        finishedLotNumber: 'LOT-BREAD-DEMO-002',
      });

      await productionOrderRepo.update(created.id, { orderNo: 'PO-DEMO-RELEASED01' });
      poReleased = (await productionOrderRepo.findOne({ where: { id: created.id } }))!;

      // Assign Org
      await productionOrderService.assignOrganization(poReleased.id!, {
        siteId: site.id!,
        factoryId: factory.id!,
        productionLineId: line.id!,
        workCenterId: mixWcId!,
        shiftId: shiftMorningId!,
      });

      // Schedule 100% batches
      const batches = await batchRepo.find({ where: { productionOrderId: poReleased.id! } });
      if (shiftCalendarId) {
        for (const b of batches) {
          await schedulingService.create({
            batchId: b.id!,
            shiftCalendarId,
            plannedStartAt: `${today}T10:00:00.000Z`,
            plannedEndAt: `${today}T13:30:00.000Z`,
          });
        }

        // Release order
        const relRes = await productionOrderService.release(poReleased.id!);
        logger.log(`  + Đã tạo và RELEASE Lệnh sản xuất: ${poReleased.orderNo} (Status: RELEASED, Outbox ID: ${relRes.outboxMessageId})`);
      }
    }

    logger.log('================================================================');
    logger.log('✅ HOÀN TẤT SEED DỮ LIỆU PHASE 1 & PHASE 2 THÀNH CÔNG 100%!');
    logger.log('================================================================');
  } catch (err) {
    logger.error('Seed dữ liệu thất bại', err);
    throw err;
  } finally {
    await app.close();
  }
}

seed().catch((err) => {
  logger.error('Seed script error', err?.stack ?? err);
  process.exit(1);
});
