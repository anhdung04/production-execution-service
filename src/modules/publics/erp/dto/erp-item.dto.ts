import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { NSItem } from '~/common/enums';

export class ErpUomConversionDto {
  @ApiProperty({ example: 'KG' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  fromUom: string;

  @ApiProperty({ example: 'G' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  toUom: string;

  @ApiProperty({ example: 1000, description: '1 fromUom = factor toUom' })
  @IsNumber()
  factor: number;
}

export class ErpItemDto {
  @ApiProperty({ example: 'RM-001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  code: string;

  @ApiProperty({ example: 'Raw Material A' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ enum: NSItem.EType })
  @IsEnum(NSItem.EType)
  type: NSItem.EType;

  @ApiProperty({ example: 'KG' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  baseUom: string;

  @ApiPropertyOptional({
    enum: NSItem.EStatus,
    default: NSItem.EStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(NSItem.EStatus)
  status?: NSItem.EStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description:
      'Override lot control. Default: true for RAW/CONSUMABLE, false for SEMI/FG',
  })
  @IsOptional()
  @IsBoolean()
  lotControlled?: boolean;

  @ApiPropertyOptional({ type: [ErpUomConversionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ErpUomConversionDto)
  uomConversions?: ErpUomConversionDto[];
}

export class ErpPushItemsDto {
  @ApiProperty({ type: [ErpItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ErpItemDto)
  items: ErpItemDto[];
}

export type ErpItemPushAction = 'CREATED' | 'UPDATED';

export class ErpItemPushResultDto {
  @ApiProperty()
  code: string;

  @ApiProperty()
  id: string;

  @ApiProperty({ enum: ['CREATED', 'UPDATED'] })
  action: ErpItemPushAction;
}

export class ErpPushItemsResponseDto {
  @ApiProperty()
  imported: number;

  @ApiProperty({ type: [ErpItemPushResultDto] })
  results: ErpItemPushResultDto[];
}
