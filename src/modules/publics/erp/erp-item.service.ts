import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { BusinessException } from '~/@systems/exceptions';
import { NSItem } from '~/common/enums';
import {
  ItemRepo,
  UomConversionRepo,
} from '~/domains/primary';
import {
  ErpItemDto,
  ErpItemPushResultDto,
  ErpPushItemsDto,
  ErpPushItemsResponseDto,
  ErpUomConversionDto,
} from './dto/erp-item.dto';

@Injectable()
export class ErpItemService {
  constructor(
    @InjectRepo(ItemRepo) private readonly itemRepo: ItemRepo,
    @InjectRepo(UomConversionRepo)
    private readonly uomConversionRepo: UomConversionRepo,
  ) {}

  @DefTransaction()
  async pushItems(dto: ErpPushItemsDto): Promise<ErpPushItemsResponseDto> {
    const results: ErpItemPushResultDto[] = [];

    for (const itemDto of dto.items) {
      this.validateUomConversions(itemDto.code, itemDto.uomConversions);

      const existing = await this.itemRepo.findOne({
        where: { code: itemDto.code },
      });

      const defaultLotControlled =
        itemDto.type === NSItem.EType.RAW ||
        itemDto.type === NSItem.EType.CONSUMABLE;

      const payload = {
        code: itemDto.code,
        name: itemDto.name,
        type: itemDto.type,
        baseUom: itemDto.baseUom,
        status: itemDto.status ?? NSItem.EStatus.ACTIVE,
        description: itemDto.description ?? null,
        lotControlled: itemDto.lotControlled ?? defaultLotControlled,
      };

      let itemId: string;
      let action: 'CREATED' | 'UPDATED';

      if (existing) {
        const updated = await this.itemRepo.save({
          ...existing,
          ...payload,
        });
        itemId = updated.id!;
        action = 'UPDATED';
      } else {
        const created = await this.itemRepo.save(payload);
        itemId = created.id!;
        action = 'CREATED';
      }

      await this.replaceUomConversions(itemId, itemDto.uomConversions ?? []);

      results.push({
        code: itemDto.code,
        id: itemId,
        action,
      });
    }

    return {
      imported: results.length,
      results,
    };
  }

  private validateUomConversions(
    itemCode: string,
    conversions?: ErpUomConversionDto[],
  ): void {
    if (!conversions?.length) {
      return;
    }

    for (const conv of conversions) {
      if (conv.factor <= 0) {
        throw new BusinessException(
          `Invalid UoM conversion for item "${itemCode}": factor must be > 0`,
        );
      }
      if (conv.fromUom === conv.toUom) {
        throw new BusinessException(
          `Invalid UoM conversion for item "${itemCode}": fromUom and toUom must differ`,
        );
      }
    }
  }

  private async replaceUomConversions(
    itemId: string,
    conversions: ErpUomConversionDto[],
  ): Promise<void> {
    await this.uomConversionRepo.delete({ itemId });

    if (!conversions.length) {
      return;
    }

    await this.uomConversionRepo.saves(
      conversions.map((conv) => ({
        itemId,
        fromUom: conv.fromUom,
        toUom: conv.toUom,
        factor: conv.factor,
      })),
    );
  }
}
