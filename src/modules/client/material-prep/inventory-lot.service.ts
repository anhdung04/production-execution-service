import { Injectable } from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { FindOptionsWhere } from 'typeorm';
import { BusinessException } from '~/@systems/exceptions';
import { NSMaterial } from '~/common/enums';
import {
  InventoryLotEntity,
  InventoryLotRepo,
  ItemRepo,
} from '~/domains/primary';
import {
  CreateInventoryLotDto,
  ListInventoryLotsQueryDto,
} from './dto';

@Injectable()
export class InventoryLotService {
  constructor(
    @InjectRepo(InventoryLotRepo)
    private readonly inventoryLotRepo: InventoryLotRepo,
    @InjectRepo(ItemRepo)
    private readonly itemRepo: ItemRepo,
  ) {}

  async create(dto: CreateInventoryLotDto): Promise<InventoryLotEntity> {
    const item = await this.itemRepo.findOne({ where: { id: dto.itemId } });
    if (!item) {
      throw new BusinessException(`Item "${dto.itemId}" not found`);
    }

    const locationCode = dto.locationCode ?? '';
    const existing = await this.inventoryLotRepo.findOne({
      where: {
        itemId: dto.itemId,
        lotNumber: dto.lotNumber,
        locationCode,
      },
    });
    if (existing) {
      throw new BusinessException(
        `Inventory lot "${dto.lotNumber}" already exists for item "${item.code}" at location "${locationCode || '(default)'}"`,
      );
    }

    return this.inventoryLotRepo.save({
      itemId: item.id!,
      itemCode: item.code,
      lotNumber: dto.lotNumber,
      qtyOnHand: dto.qtyOnHand,
      qtyReserved: 0,
      uom: dto.uom,
      locationCode,
      expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
      status: dto.status ?? NSMaterial.EInventoryLotStatus.AVAILABLE,
      isActive: dto.isActive ?? true,
    });
  }

  findAll(query: ListInventoryLotsQueryDto): Promise<InventoryLotEntity[]> {
    const where: FindOptionsWhere<InventoryLotEntity> = {};
    if (query.itemCode) {
      where.itemCode = query.itemCode;
    }
    if (query.lotNumber) {
      where.lotNumber = query.lotNumber;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }
    return this.inventoryLotRepo.find({
      where,
      order: { itemCode: 'ASC', lotNumber: 'ASC' },
    });
  }
}
