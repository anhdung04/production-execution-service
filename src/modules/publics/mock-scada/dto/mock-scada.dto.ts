import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class MockScadaBatchDto {
  @ApiProperty()
  @IsUUID()
  batchId: string;

  @ApiProperty()
  @IsString()
  batchNumber: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  plannedQty: number;

  @ApiProperty()
  @IsDateString()
  plannedStartAt: string;

  @ApiProperty()
  @IsDateString()
  plannedEndAt: string;

  @ApiProperty()
  @IsString()
  shiftCode: string;
}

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  siteCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  factoryCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  workCenterCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shiftCode?: string | null;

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

  @ApiPropertyOptional({ type: [MockScadaBatchDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MockScadaBatchDto)
  batches?: MockScadaBatchDto[];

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

  @ApiPropertyOptional()
  siteCode?: string | null;

  @ApiPropertyOptional()
  factoryCode?: string | null;

  @ApiPropertyOptional()
  workCenterCode?: string | null;

  @ApiPropertyOptional()
  shiftCode?: string | null;

  @ApiProperty()
  plannedQty: number;

  @ApiProperty()
  uom: string;

  @ApiProperty()
  batchCount: number;

  @ApiProperty({ type: [String] })
  batchNumbers: string[];

  @ApiPropertyOptional({ type: [MockScadaBatchDto] })
  batches?: MockScadaBatchDto[];

  @ApiProperty()
  releasedAt: string;

  @ApiProperty()
  receivedAt: string;
}
