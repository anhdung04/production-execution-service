import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class AcceptBatchCompletionDto {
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
    example: 'scada-complete-123',
    description: 'Idempotency key — same value returns prior result without double-count',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  externalId: string;

  @ApiProperty({ example: '2026-08-02T12:00:00.000Z' })
  @IsDateString()
  completedAt: string;

  @ApiProperty({ example: 40 })
  @IsNumber()
  @Min(0.000001)
  qty: number;

  @ApiProperty({ example: 'PCS' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @ApiPropertyOptional({ example: 'LOT-20260802-001' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  lotNumber?: string | null;

  @ApiPropertyOptional({ example: 'OP-01' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  operatorId?: string | null;
}

export class AcceptBatchCompletionResponseDto {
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
  batchActualQty: number;

  @ApiProperty()
  transactionId: string;

  @ApiProperty()
  orderMaterialId: string;

  @ApiProperty()
  productActualQty: number;

  @ApiProperty()
  externalId: string;
}
