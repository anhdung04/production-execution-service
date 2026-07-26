import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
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
  scrapPercent?: number;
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

  @ApiProperty({ example: 'FG-001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  outputItemCode: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(0.000001)
  outputQty: number;

  @ApiProperty({ example: 'PCS' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  outputUom: string;

  @ApiProperty({ type: [ErpRecipeLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ErpRecipeLineDto)
  lines: ErpRecipeLineDto[];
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
