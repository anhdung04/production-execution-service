import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TraceInputLotDto {
  @ApiProperty()
  batchMaterialLotId: string;

  @ApiProperty()
  lotNumber: string;

  @ApiProperty()
  itemId: string;

  @ApiProperty()
  itemCode: string;

  @ApiProperty()
  qty: number;

  @ApiProperty()
  uom: string;

  @ApiPropertyOptional()
  inventoryLotId?: string | null;
}

export class TraceFinishedGoodLotDto {
  @ApiProperty()
  finishedGoodLotId: string;

  @ApiProperty()
  lotNumber: string;

  @ApiProperty()
  itemId: string;

  @ApiProperty()
  itemCode: string;

  @ApiProperty()
  qty: number;

  @ApiProperty()
  uom: string;

  @ApiProperty()
  batchId: string;

  @ApiProperty()
  productionOrderId: string;

  @ApiProperty()
  producedAt: Date;
}

export class TraceBackwardResponseDto {
  @ApiProperty({ example: 'PO-001-BATCH-001' })
  lotNumber: string;

  @ApiProperty({ type: [TraceFinishedGoodLotDto] })
  finishedGoodLots: TraceFinishedGoodLotDto[];

  @ApiProperty({ type: [TraceInputLotDto] })
  inputLots: TraceInputLotDto[];
}

export class TraceForwardResponseDto {
  @ApiProperty({ example: 'LOT-FLOUR-001' })
  lotNumber: string;

  @ApiProperty({ type: [TraceInputLotDto] })
  inputUsages: TraceInputLotDto[];

  @ApiProperty({ type: [TraceFinishedGoodLotDto] })
  finishedGoodLots: TraceFinishedGoodLotDto[];
}

export class BatchLotsResponseDto {
  @ApiProperty()
  batchId: string;

  @ApiProperty({ type: [TraceInputLotDto] })
  inputLots: TraceInputLotDto[];

  @ApiPropertyOptional({ type: TraceFinishedGoodLotDto, nullable: true })
  finishedGoodLot: TraceFinishedGoodLotDto | null;
}
