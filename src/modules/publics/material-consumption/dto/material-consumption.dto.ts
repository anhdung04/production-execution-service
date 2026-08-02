import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class MaterialConsumptionLineDto {
  @ApiProperty({ example: 'RM-FLOUR' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  itemCode: string;

  @ApiProperty({ example: 12.5 })
  @IsNumber()
  @Min(0.000001)
  qty: number;

  @ApiProperty({ example: 'KG' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @ApiPropertyOptional({ example: 'L1' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  lotNumber?: string | null;
}

export class AcceptMaterialConsumptionDto {
  @ApiProperty({ example: 'PO-20260802-ABCD1234' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  orderNo: string;

  @ApiProperty({ example: 'BATCH-001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  batchNumber: string;

  @ApiProperty({
    example: 'scada-evt-123',
    description: 'Idempotency key — same value returns prior result without double-count',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  externalId: string;

  @ApiProperty({ example: '2026-08-02T10:00:00.000Z' })
  @IsDateString()
  consumedAt: string;

  @ApiPropertyOptional({ example: 'OP-01' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  operatorId?: string | null;

  @ApiProperty({ type: [MaterialConsumptionLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => MaterialConsumptionLineDto)
  lines: MaterialConsumptionLineDto[];
}

export class MaterialConsumptionLineResultDto {
  @ApiProperty()
  transactionId: string;

  @ApiProperty()
  itemCode: string;

  @ApiProperty()
  qty: number;

  @ApiProperty()
  uom: string;

  @ApiProperty()
  orderMaterialId: string;

  @ApiProperty()
  actualQty: number;
}

export class AcceptMaterialConsumptionResponseDto {
  @ApiProperty()
  accepted: boolean;

  @ApiProperty({
    description: 'true when externalId was already processed',
  })
  duplicate: boolean;

  @ApiProperty()
  productionOrderId: string;

  @ApiProperty()
  orderNo: string;

  @ApiProperty()
  orderStatus: string;

  @ApiProperty()
  batchId: string;

  @ApiProperty()
  batchNumber: string;

  @ApiProperty()
  batchStatus: string;

  @ApiProperty()
  externalId: string;

  @ApiProperty({ type: [MaterialConsumptionLineResultDto] })
  lines: MaterialConsumptionLineResultDto[];
}
