import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class MockScadaReceiveOrderDto {
  @ApiProperty({ example: 'ProductionOrderReleased' })
  @IsString()
  eventType: string;

  @ApiProperty()
  @IsUUID()
  orderId: string;

  @ApiProperty({ example: 'PO-20260801-ABCD1234' })
  @IsString()
  orderNo: string;

  @ApiProperty()
  @IsUUID()
  itemId: string;

  @ApiProperty({ example: 'RCP-BREAD' })
  @IsString()
  recipeCode: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(1)
  recipeVersion: number;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(0.000001)
  plannedQty: number;

  @ApiProperty({ example: 'PCS' })
  @IsString()
  uom: string;

  @ApiPropertyOptional({ example: 'LINE-01' })
  @IsOptional()
  @IsString()
  lineCode?: string | null;

  @ApiPropertyOptional({ example: 'LOT-20260801-XYZ' })
  @IsOptional()
  @IsString()
  finishedLotNumber?: string | null;

  @ApiProperty({ example: 3 })
  @IsNumber()
  @Min(0)
  batchCount: number;

  @ApiProperty({ example: ['BATCH-001', 'BATCH-002', 'BATCH-003'] })
  @IsArray()
  @IsString({ each: true })
  batchNumbers: string[];

  @ApiProperty({ example: '2026-08-01T10:00:00.000Z' })
  @IsString()
  releasedAt: string;
}

export class MockScadaReceiveOrderResponseDto {
  @ApiProperty()
  accepted: boolean;

  @ApiProperty()
  receivedAt: string;

  @ApiProperty()
  orderId: string;

  @ApiProperty()
  orderNo: string;

  @ApiProperty({ description: 'true if this orderId was already received before' })
  duplicate: boolean;
}

export class MockScadaReceivedOrderDto {
  @ApiProperty()
  orderId: string;

  @ApiProperty()
  orderNo: string;

  @ApiProperty()
  lineCode: string | null;

  @ApiProperty()
  plannedQty: number;

  @ApiProperty()
  uom: string;

  @ApiProperty()
  batchCount: number;

  @ApiProperty({ type: [String] })
  batchNumbers: string[];

  @ApiProperty()
  releasedAt: string;

  @ApiProperty()
  receivedAt: string;
}
