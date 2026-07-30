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

  @ApiProperty({ example: 'LINE-01' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  lineCode: string;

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

  @ApiProperty()
  lineCode: string;

  @ApiPropertyOptional()
  finishedLotNumber?: string | null;

  @ApiPropertyOptional()
  plannedStartAt?: Date | null;

  @ApiPropertyOptional()
  plannedEndAt?: Date | null;

  @ApiProperty({ type: [OrderMaterialResponseDto], default: [] })
  materials: OrderMaterialResponseDto[];

  @ApiProperty({ type: 'array', default: [] })
  batches: [];
}
