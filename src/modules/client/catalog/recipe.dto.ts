import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { NSRecipe } from '~/common/enums';

const toBoolean = ({ value }: { value: unknown }): unknown => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
};

export class RecipeMaterialDto {
  @IsInt()
  @Min(1)
  lineNo: number;

  @IsUUID()
  itemId: string;

  @IsOptional()
  @IsEnum(NSRecipe.EMaterialLineType)
  lineType?: NSRecipe.EMaterialLineType = NSRecipe.EMaterialLineType.ING;

  @IsNumber()
  @Min(0.000001)
  qty: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  scrapPercent?: number = 0;
}

export class RecipeResourceUsageDto {
  @IsInt()
  @Min(1)
  lineNo: number;

  @IsUUID()
  resourceId: string;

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
  setupMinutes?: number = 0;

  @IsOptional()
  @IsNumber()
  @Min(0)
  runMinutes?: number = 0;
}

export class RecipeOperationDto {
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
  standardSetupMinutes?: number = 0;

  @IsOptional()
  @IsNumber()
  @Min(0)
  standardRunMinutes?: number = 0;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecipeMaterialDto)
  materials?: RecipeMaterialDto[] = [];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecipeResourceUsageDto)
  resources?: RecipeResourceUsageDto[] = [];
}

export class RecipeOutputDto {
  @IsInt()
  @Min(1)
  lineNo: number;

  @IsUUID()
  itemId: string;

  @IsEnum(NSRecipe.EOutputType)
  type: NSRecipe.EOutputType;

  @IsNumber()
  @Min(0.000001)
  qty: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  operationCode?: string;
}

export class ReplaceRecipeRoutingDto {
  @ApiProperty({ type: [RecipeOperationDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecipeOperationDto)
  operations: RecipeOperationDto[];

  @ApiProperty({ type: [RecipeOutputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecipeOutputDto)
  outputs: RecipeOutputDto[];
}

export class CloneRecipeDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  version: number;
}

export class CreateResourceDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  code: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ enum: NSRecipe.EResourceType })
  @IsEnum(NSRecipe.EResourceType)
  type: NSRecipe.EResourceType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  workCenterId?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class ListResourcesQueryDto {
  @ApiPropertyOptional({ enum: NSRecipe.EResourceType })
  @IsOptional()
  @IsEnum(NSRecipe.EResourceType)
  type?: NSRecipe.EResourceType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  workCenterId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  isActive?: boolean;
}
