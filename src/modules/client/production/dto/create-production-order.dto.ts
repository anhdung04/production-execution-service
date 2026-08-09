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
import { NSProduction } from '~/common/enums';

export class CreateProductionOrderDto {
  @ApiProperty({ example: 'FG-BREAD' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  itemCode: string;

  @ApiProperty({ example: 'RCP-BREAD' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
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
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @ApiProperty({
    example: 40,
    description: 'Max qty per batch in order UoM; last batch may be smaller',
  })
  @IsNumber()
  @Min(0.000001)
  batchSize: number;

  @ApiPropertyOptional({
    example: 'LINE-01',
    deprecated: true,
    description: 'Deprecated code snapshot; use the assignment endpoint',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  lineCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  plannedStartAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  plannedEndAt?: string;

  @ApiPropertyOptional({ example: 'LOT-2026-001' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  finishedLotNumber?: string;
}

export class OrderMaterialResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  itemId: string;

  @ApiProperty()
  itemCode: string;

  @ApiProperty()
  itemName: string;

  @ApiProperty({ enum: NSProduction.ELineType })
  lineType: NSProduction.ELineType;

  @ApiProperty()
  planQty: number;

  @ApiProperty()
  actualQty: number;

  @ApiProperty()
  uom: string;

  @ApiProperty()
  lineNo: number;
}

export class BatchResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  batchNumber: string;

  @ApiProperty({ enum: NSProduction.EBatchStatus })
  status: NSProduction.EBatchStatus;

  @ApiProperty()
  planQty: number;

  @ApiProperty()
  actualQty: number;

  @ApiProperty()
  uom: string;
}

export class CreateProductionOrderResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  orderNo: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  plannedQty: number;

  @ApiProperty()
  uom: string;

  @ApiProperty()
  itemId: string;

  @ApiProperty()
  recipeId: string;

  @ApiProperty()
  recipeCode: string;

  @ApiProperty()
  recipeVersion: number;

  @ApiPropertyOptional({
    nullable: true,
    deprecated: true,
    description: 'Production line code snapshot',
  })
  lineCode: string | null;

  @ApiPropertyOptional()
  finishedLotNumber?: string | null;

  @ApiPropertyOptional()
  plannedStartAt?: Date | null;

  @ApiPropertyOptional()
  plannedEndAt?: Date | null;

  @ApiProperty({ type: [OrderMaterialResponseDto], default: [] })
  materials: OrderMaterialResponseDto[];

  @ApiProperty({ type: [BatchResponseDto], default: [] })
  batches: BatchResponseDto[];
}
