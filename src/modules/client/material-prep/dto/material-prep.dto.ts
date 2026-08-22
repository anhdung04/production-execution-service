import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { NSMaterial } from '~/common/enums';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const normalizeCode = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

const toBoolean = ({ value }: { value: unknown }): unknown => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
};

export class CreateInventoryLotDto {
  @ApiProperty()
  @IsUUID()
  itemId: string;

  @ApiProperty({ example: 'LOT-FLOUR-001' })
  @Transform(normalizeCode)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  lotNumber: string;

  @ApiProperty({ example: 10000 })
  @IsNumber()
  @Min(0)
  qtyOnHand: number;

  @ApiProperty({ example: 'G' })
  @Transform(normalizeCode)
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @ApiPropertyOptional({ example: 'WH-01', default: '' })
  @IsOptional()
  @Transform(normalizeCode)
  @IsString()
  @MaxLength(64)
  locationCode?: string = '';

  @ApiPropertyOptional({ example: '2026-12-31T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  expiryDate?: string | null;

  @ApiPropertyOptional({
    enum: NSMaterial.EInventoryLotStatus,
    default: NSMaterial.EInventoryLotStatus.AVAILABLE,
  })
  @IsOptional()
  @IsEnum(NSMaterial.EInventoryLotStatus)
  status?: NSMaterial.EInventoryLotStatus =
    NSMaterial.EInventoryLotStatus.AVAILABLE;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class ListInventoryLotsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(normalizeCode)
  @IsString()
  @MaxLength(64)
  itemCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(normalizeCode)
  @IsString()
  @MaxLength(64)
  lotNumber?: string;

  @ApiPropertyOptional({ enum: NSMaterial.EInventoryLotStatus })
  @IsOptional()
  @IsEnum(NSMaterial.EInventoryLotStatus)
  status?: NSMaterial.EInventoryLotStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  isActive?: boolean;
}

export class CreateMaterialRequestFromOrderDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  note?: string;
}

export class ListMaterialRequestsQueryDto {
  @ApiProperty()
  @IsUUID()
  productionOrderId: string;
}

export class AllocateLineDto {
  @ApiProperty()
  @IsUUID()
  requestLineId: string;

  @ApiProperty()
  @IsUUID()
  inventoryLotId: string;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(0.000001)
  qty: number;
}

export class AllocateMaterialRequestDto {
  @ApiProperty({ type: [AllocateLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AllocateLineDto)
  lines: AllocateLineDto[];
}

export class IssueMaterialRequestDto {
  @ApiPropertyOptional({
    description: 'Allocation IDs to issue; omit to issue all RESERVED',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  allocationIds?: string[];
}

export class ReturnMaterialRequestDto {
  @ApiProperty()
  @IsUUID()
  allocationId: string;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0.000001)
  qty: number;
}
