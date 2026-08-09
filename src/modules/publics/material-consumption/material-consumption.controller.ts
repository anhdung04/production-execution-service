import { Body, UseGuards } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import { ScadaSignatureGuard } from '~/modules/@share/auth';
import {
  AcceptMaterialConsumptionDto,
  AcceptMaterialConsumptionResponseDto,
} from './dto/material-consumption.dto';
import { MaterialConsumptionService } from './material-consumption.service';

@DefController('scada')
@UseGuards(ScadaSignatureGuard)
@ApiHeader({ name: 'x-scada-timestamp', required: true })
@ApiHeader({ name: 'x-scada-signature', required: true })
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
