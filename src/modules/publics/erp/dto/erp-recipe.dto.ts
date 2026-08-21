import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { NSRecipe } from '~/common/enums';

export class ErpRecipeLineDto {
  @ApiProperty({ example: 10 })
  @IsInt()
  @Min(1)
  lineNo: number;

  @ApiProperty({ example: 'RM-001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  componentItemCode: string;

  @ApiProperty({ example: 2.5 })
  @IsNumber()
  @Min(0.000001)
  qty: number;

  @ApiProperty({ example: 'KG' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @ApiPropertyOptional({ example: 0, description: 'Scrap percent (0–100)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  scrapPercent?: number;
}

export class ErpRecipeResourceDto {
  @IsInt()
  @Min(1)
  lineNo: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  resourceCode: string;

  @IsNumber()
  @Min(0.000001)
  requiredQty: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  setupMinutes?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  runMinutes?: number;
}

export class ErpRecipeOutputDto {
  @IsInt()
  @Min(1)
  lineNo: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  itemCode: string;

  @IsEnum(NSRecipe.EOutputType)
  type: NSRecipe.EOutputType;

  @IsNumber()
  @Min(0.000001)
  qty: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;
}

export class ErpRecipeOperationDto {
  @IsInt()
  @Min(1)
  sequenceNo: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  operationCode: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsOptional()
  @IsUUID()
  workCenterId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  standardSetupMinutes?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  standardRunMinutes?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ErpRecipeLineDto)
  materials?: ErpRecipeLineDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ErpRecipeResourceDto)
  resources?: ErpRecipeResourceDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ErpRecipeOutputDto)
  outputs?: ErpRecipeOutputDto[];
}

export class ErpPushRecipeDto {
  @ApiProperty({ example: 'RCP-FG-001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  code: string;

  @ApiProperty({ example: 'Finished Good Recipe A' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  version: number;

  @ApiPropertyOptional({
    enum: NSRecipe.EStatus,
    default: NSRecipe.EStatus.DRAFT,
  })
  @IsOptional()
  @IsEnum(NSRecipe.EStatus)
  status?: NSRecipe.EStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  effectiveTo?: string;

  @ApiPropertyOptional({ example: 'FG-001' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  outputItemCode?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0.000001)
  outputQty?: number;

  @ApiPropertyOptional({ example: 'PCS' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  outputUom?: string;

  @ApiPropertyOptional({ type: [ErpRecipeLineDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ErpRecipeLineDto)
  lines?: ErpRecipeLineDto[];

  @ApiPropertyOptional({ type: [ErpRecipeOperationDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ErpRecipeOperationDto)
  operations?: ErpRecipeOperationDto[];
}

export class ErpPushRecipeResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  code: string;

  @ApiProperty()
  version: number;

  @ApiProperty({ enum: ['CREATED'] })
  action: 'CREATED';
}
