import 'reflect-metadata';
import 'extensionsjs';
import * as dotenv from 'dotenv';
dotenv.config();

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { setupTransactionContext } from 'ape-nestjs-typeorm3-kit';
import { AppModule } from '~/app.module';
import {
  FactoryRepo,
  ProductionLineRepo,
  ShiftCalendarRepo,
  ShiftRepo,
  SiteRepo,
  WorkCenterRepo,
} from '~/domains/primary';

const logger = new Logger('SeedOrganizationData');

async function seed() {
  setupTransactionContext();
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const siteRepo = app.get(SiteRepo);
    const factoryRepo = app.get(FactoryRepo);
    const lineRepo = app.get(ProductionLineRepo);
    const workCenterRepo = app.get(WorkCenterRepo);
    const shiftRepo = app.get(ShiftRepo);
    const calendarRepo = app.get(ShiftCalendarRepo);

    logger.log('--- SEEDING MES ORGANIZATION HIERARCHY (ISA-95 LEVEL 3) ---');

    // 1. SITES
    const siteData = [
      {
        code: 'SITE-BD-01',
        name: 'Nhà Máy Thông Minh Bình Dương (VSIP 2 Campus)',
        timezone: 'Asia/Ho_Chi_Minh',
        isActive: true,
      },
      {
        code: 'SITE-BN-01',
        name: 'Tổ Hợp Công Nghệ Cao Bắc Ninh (Yên Phong Campus)',
        timezone: 'Asia/Ho_Chi_Minh',
        isActive: true,
      },
      {
        code: 'SITE-DN-01',
        name: 'Cơ Sở Chế Biến Thực Phẩm Đà Nẵng (Hòa Khánh Campus)',
        timezone: 'Asia/Ho_Chi_Minh',
        isActive: true,
      },
    ];

    const sitesMap = new Map<string, string>();
    for (const item of siteData) {
      let site = await siteRepo.findOne({ where: { code: item.code } });
      if (!site) {
        site = await siteRepo.save(item);
        logger.log(`Created Site: [${item.code}] ${item.name}`);
      } else {
        logger.log(`Existing Site: [${item.code}]`);
      }
      sitesMap.set(item.code, site.id!);
    }

    // 2. FACTORIES
    const factoryData = [
      {
        siteCode: 'SITE-BD-01',
        code: 'FAC-BD-BAKERY',
        name: 'Phân Xưởng Chế Biến Bánh Mì & Thực Phẩm 01',
        isActive: true,
      },
      {
        siteCode: 'SITE-BD-01',
        code: 'FAC-BD-PACKAGING',
        name: 'Phân Xưởng Bao Bì & Đóng Gói Tự Động 02',
        isActive: true,
      },
      {
        siteCode: 'SITE-BN-01',
        code: 'FAC-BN-ELECTRONICS',
        name: 'Phân Xưởng Sản Xuất Linh Kiện & Bản Mạch SMT',
        isActive: true,
      },
      {
        siteCode: 'SITE-DN-01',
        code: 'FAC-DN-BEVERAGE',
        name: 'Phân Xưởng Chế Biến & Chiết Rót Đồ Uống',
        isActive: true,
      },
    ];

    const factoriesMap = new Map<string, string>();
    for (const item of factoryData) {
      const siteId = sitesMap.get(item.siteCode);
      if (!siteId) continue;

      let factory = await factoryRepo.findOne({ where: { code: item.code } });
      if (!factory) {
        factory = await factoryRepo.save({
          siteId,
          code: item.code,
          name: item.name,
          isActive: item.isActive,
        });
        logger.log(`Created Factory: [${item.code}] ${item.name}`);
      } else {
        logger.log(`Existing Factory: [${item.code}]`);
      }
      factoriesMap.set(item.code, factory.id!);
    }

    // 3. PRODUCTION LINES
    const lineData = [
      {
        factoryCode: 'FAC-BD-BAKERY',
        code: 'LINE-BAKERY-01',
        name: 'Dây Chuyền Bánh Mì Tự Động 01 (Auto Bakery Line 01)',
        isActive: true,
      },
      {
        factoryCode: 'FAC-BD-BAKERY',
        code: 'LINE-BAKERY-02',
        name: 'Dây Chuyền Bánh Quy Năng Suất Cao 02',
        isActive: true,
      },
      {
        factoryCode: 'FAC-BD-PACKAGING',
        code: 'LINE-PACK-01',
        name: 'Dây Chuyền Đóng Gói Hộp & Dán Nhãn Tốc Độ Cao 01',
        isActive: true,
      },
      {
        factoryCode: 'FAC-BN-ELECTRONICS',
        code: 'LINE-SMT-01',
        name: 'Dây Chuyền Gắn Chíp SMT Tự Động 01',
        isActive: true,
      },
      {
        factoryCode: 'FAC-DN-BEVERAGE',
        code: 'LINE-BOTTLING-01',
        name: 'Dây Chuyền Chiết Rót & Đóng Nắp Chai Vô Trùng 01',
        isActive: true,
      },
    ];

    const linesMap = new Map<string, string>();
    for (const item of lineData) {
      const factoryId = factoriesMap.get(item.factoryCode);
      if (!factoryId) continue;

      let line = await lineRepo.findOne({ where: { code: item.code } });
      if (!line) {
        line = await lineRepo.save({
          factoryId,
          code: item.code,
          name: item.name,
          isActive: item.isActive,
        });
        logger.log(`Created Production Line: [${item.code}] ${item.name}`);
      } else {
        logger.log(`Existing Production Line: [${item.code}]`);
      }
      linesMap.set(item.code, line.id!);
    }

    // 4. WORK CENTERS (Trạm làm việc hạt nhân / OEE)
    const workCenterData = [
      {
        lineCode: 'LINE-BAKERY-01',
        code: 'WC-MIX-01',
        name: 'Trạm Nhào Trộn Bột Tự Động (Auto Mixer 01)',
        isActive: true,
      },
      {
        lineCode: 'LINE-BAKERY-01',
        code: 'WC-OVEN-01',
        name: 'Trạm Lò Nướng Hầm Băng Chuyền (Tunnel Oven 01)',
        isActive: true,
      },
      {
        lineCode: 'LINE-BAKERY-01',
        code: 'WC-COOL-01',
        name: 'Trạm Làm Nguội & Cắt Lát (Cooling & Slicer 01)',
        isActive: true,
      },
      {
        lineCode: 'LINE-PACK-01',
        code: 'WC-FLOW-01',
        name: 'Trạm Bọc Màng Nilon Khí Trơ (Flow Wrapper 01)',
        isActive: true,
      },
      {
        lineCode: 'LINE-PACK-01',
        code: 'WC-CARTON-01',
        name: 'Trạm Đóng Thùng Carton & Robot Xếp Pallet (Case Packer)',
        isActive: true,
      },
      {
        lineCode: 'LINE-SMT-01',
        code: 'WC-PRINT-01',
        name: 'Trạm In Kem Hàn Bề Mặt Solder Paste (Printer 01)',
        isActive: true,
      },
      {
        lineCode: 'LINE-SMT-01',
        code: 'WC-PICK-01',
        name: 'Trạm Gắp Đặt Linh Kiện Chip Tốc Độ Cao (Pick & Place 01)',
        isActive: true,
      },
      {
        lineCode: 'LINE-SMT-01',
        code: 'WC-REFLOW-01',
        name: 'Trạm Hàn Đối Lưu Khí Nóng (Reflow Oven 01)',
        isActive: true,
      },
    ];

    const workCentersMap = new Map<string, string>();
    for (const item of workCenterData) {
      const productionLineId = linesMap.get(item.lineCode);
      if (!productionLineId) continue;

      let wc = await workCenterRepo.findOne({ where: { code: item.code } });
      if (!wc) {
        wc = await workCenterRepo.save({
          productionLineId,
          code: item.code,
          name: item.name,
          isActive: item.isActive,
        });
        logger.log(`Created Work Center: [${item.code}] ${item.name}`);
      } else {
        logger.log(`Existing Work Center: [${item.code}]`);
      }
      workCentersMap.set(item.code, wc.id!);
    }

    // 5. SHIFTS (Ca làm việc theo từng Trạm)
    const shiftTemplates = [
      {
        codeSuffix: 'CA1',
        name: 'Ca 1 (Ca Sáng: 06:00 - 14:00)',
        startTime: '06:00',
        endTime: '14:00',
      },
      {
        codeSuffix: 'CA2',
        name: 'Ca 2 (Ca Chiều: 14:00 - 22:00)',
        startTime: '14:00',
        endTime: '22:00',
      },
      {
        codeSuffix: 'CA3',
        name: 'Ca 3 (Ca Đêm: 22:00 - 06:00)',
        startTime: '22:00',
        endTime: '06:00',
      },
    ];

    const allShiftIds: string[] = [];
    for (const [wcCode, wcId] of workCentersMap.entries()) {
      for (const st of shiftTemplates) {
        const shiftCode = `SHIFT-${wcCode}-${st.codeSuffix}`;
        let shift = await shiftRepo.findOne({ where: { code: shiftCode } });
        if (!shift) {
          shift = await shiftRepo.save({
            workCenterId: wcId,
            code: shiftCode,
            name: `${st.name} - ${wcCode}`,
            startTime: st.startTime,
            endTime: st.endTime,
            crossesMidnight: st.startTime > st.endTime,
            isActive: true,
          });
          logger.log(`Created Shift: [${shiftCode}]`);
        }
        allShiftIds.push(shift.id!);
      }
    }

    // 6. SHIFT CALENDARS (Lập lịch ca 30 ngày cho các ca của xưởng chính)
    logger.log('--- Seeding Shift Calendar for next 30 days ---');
    const today = new Date();
    let seededCalendarCount = 0;

    for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
      const d = new Date(today);
      d.setDate(today.getDate() + dayOffset);
      const workingDate = d.toISOString().slice(0, 10);

      // Seed for first 6 primary shifts
      for (const shiftId of allShiftIds.slice(0, 6)) {
        const existing = await calendarRepo.findOne({
          where: { shiftId, workingDate },
        });
        if (!existing) {
          await calendarRepo.save({
            shiftId,
            workingDate,
            capacityMinutes: 420, // 8h - 1h break = 420 min available
            note: `Lịch sản xuất tiêu chuẩn ngày ${workingDate}`,
          });
          seededCalendarCount++;
        }
      }
    }

    logger.log(`Seeded ${seededCalendarCount} shift calendar slots for operations`);
    logger.log('=== SEED COMPLETED SUCCESSFULLY ===');
  } finally {
    await app.close();
  }
}

seed().catch((err) => {
  logger.error('Seed organization failed', err?.stack ?? err);
  process.exit(1);
});
