import { Body } from '@nestjs/common';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import {
  AcceptMaterialConsumptionDto,
  AcceptMaterialConsumptionResponseDto,
} from './dto/material-consumption.dto';
import { MaterialConsumptionService } from './material-consumption.service';

@DefController('scada')
export class MaterialConsumptionController {
  constructor(
    private readonly materialConsumptionService: MaterialConsumptionService,
  ) {}

  @DefPost('material-consumption', {
    summary:
      'SCADA webhook: record material consumption (WIP_ISSUE ledger + actualQty rollup)',
    bodyType: AcceptMaterialConsumptionDto,
  })
  async accept(
    @Body() dto: AcceptMaterialConsumptionDto,
  ): Promise<AcceptMaterialConsumptionResponseDto> {
    return this.materialConsumptionService.accept(dto);
  }
}
