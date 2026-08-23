import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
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
import { Type } from 'class-transformer';
import { NSQuality } from '~/common/enums';

export class CreateQualityPlanCharacteristicDto {
  @ApiProperty({ example: 'MOISTURE' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  characteristicCode: string;

  @ApiProperty({ example: 'Moisture content' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name: string;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsNumber()
  specMin?: number;

  @ApiPropertyOptional({ example: 14 })
  @IsOptional()
  @IsNumber()
  specMax?: number;

  @ApiPropertyOptional({ example: '%' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  uom?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number;
}

export class CreateQualityPlanDto {
  @ApiProperty()
  @IsUUID()
  itemId: string;

  @ApiProperty({ example: 'QP-BREAD' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  planCode: string;

  @ApiProperty({ example: 'Bread final inspection' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ type: [CreateQualityPlanCharacteristicDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQualityPlanCharacteristicDto)
  characteristics?: CreateQualityPlanCharacteristicDto[];
}

export class AddQualityPlanCharacteristicsDto {
  @ApiProperty({ type: [CreateQualityPlanCharacteristicDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQualityPlanCharacteristicDto)
  characteristics: CreateQualityPlanCharacteristicDto[];
}

export class StartQualityInspectionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  qualityPlanId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class RecordInspectionResultDto {
  @ApiProperty({ example: 'MOISTURE' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  characteristicCode: string;

  @ApiProperty({ example: 'Moisture content' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  specMin?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  specMax?: number;

  @ApiProperty({ example: 12.5 })
  @IsNumber()
  measuredValue: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  uom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class CompleteQualityInspectionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({ type: [RecordInspectionResultDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecordInspectionResultDto)
  results?: RecordInspectionResultDto[];
}

export class CreateNonConformanceDto {
  @ApiProperty()
  @IsUUID()
  batchId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  inspectionId?: string;

  @ApiProperty({ example: 5 })
  @IsNumber()
  @Min(0)
  qty: number;

  @ApiProperty({ example: 'PCS' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uom: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class DispositionNonConformanceDto {
  @ApiProperty({ enum: NSQuality.EDisposition })
  @IsEnum(NSQuality.EDisposition)
  disposition: NSQuality.EDisposition;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class ReleaseQualityHoldDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class ReleaseFinishedGoodDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class RequestDeviationApprovalDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}
