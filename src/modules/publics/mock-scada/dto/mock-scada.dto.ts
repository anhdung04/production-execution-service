import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { NSProduction, NSRecipe } from '~/common/enums';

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

export class MockScadaMaterialDto {
  @IsInt()
  lineNo: number;

  @IsOptional()
  @IsInt()
  sourceLineNo?: number | null;

  @IsUUID()
  itemId: string;

  @IsString()
  itemCode: string;

  @IsString()
  itemName: string;

  @IsEnum(NSProduction.ELineType)
  lineType: NSProduction.ELineType;

  @IsNumber()
  @Min(0)
  planQty: number;

  @IsNumber()
  @Min(0)
  actualQty: number;

  @IsString()
  uom: string;

  @IsNumber()
  @Min(0)
  scrapPercent: number;
}

export class MockScadaResourceDto {
  @IsInt()
  lineNo: number;

  @IsUUID()
  resourceId: string;

  @IsString()
  resourceCode: string;

  @IsString()
  resourceName: string;

  @IsEnum(NSRecipe.EResourceType)
  resourceType: NSRecipe.EResourceType;

  @IsNumber()
  @Min(0)
  planQty: number;

  @IsNumber()
  @Min(0)
  actualQty: number;

  @IsString()
  uom: string;

  @IsNumber()
  @Min(0)
  plannedSetupMinutes: number;

  @IsNumber()
  @Min(0)
  plannedRunMinutes: number;
}

export class MockScadaOperationDto {
  @IsInt()
  sequenceNo: number;

  @IsString()
  operationCode: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsUUID()
  workCenterId?: string | null;

  @IsOptional()
  @IsString()
  workCenterCode?: string | null;

  @IsNumber()
  @Min(0)
  plannedSetupMinutes: number;

  @IsNumber()
  @Min(0)
  plannedRunMinutes: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MockScadaMaterialDto)
  materials: MockScadaMaterialDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MockScadaResourceDto)
  resources: MockScadaResourceDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MockScadaMaterialDto)
  outputs: MockScadaMaterialDto[];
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

  @ApiProperty()
  @IsUUID()
  recipeHeaderId: string;

  @ApiProperty()
  @IsUUID()
  recipeVersionId: string;

  @ApiProperty()
  @IsString()
  recipeContentHash: string;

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

  @ApiProperty({ type: [MockScadaOperationDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MockScadaOperationDto)
  operations: MockScadaOperationDto[];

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
  recipeHeaderId: string;

  @ApiProperty()
  recipeVersionId: string;

  @ApiProperty()
  recipeContentHash: string;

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

  @ApiProperty({ type: [MockScadaOperationDto] })
  operations: MockScadaOperationDto[];

  @ApiProperty()
  releasedAt: string;

  @ApiProperty()
  receivedAt: string;
}
