import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]*$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const normalizeCode = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

const toBoolean = ({ value }: { value: unknown }): unknown => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
};

export class CreateSiteDto {
  @ApiProperty({ example: 'SITE-HCM' })
  @Transform(normalizeCode)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Matches(CODE_PATTERN)
  code: string;

  @ApiProperty({ example: 'Ho Chi Minh Site' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'Asia/Ho_Chi_Minh' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  timezone: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class CreateFactoryDto {
  @ApiProperty()
  @IsUUID()
  siteId: string;

  @ApiProperty({ example: 'FACTORY-01' })
  @Transform(normalizeCode)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Matches(CODE_PATTERN)
  code: string;

  @ApiProperty({ example: 'Main Factory' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class CreateProductionLineDto {
  @ApiProperty()
  @IsUUID()
  factoryId: string;

  @ApiProperty({ example: 'LINE-01' })
  @Transform(normalizeCode)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Matches(CODE_PATTERN)
  code: string;

  @ApiProperty({ example: 'Packing Line 01' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class CreateWorkCenterDto {
  @ApiProperty()
  @IsUUID()
  productionLineId: string;

  @ApiProperty({ example: 'WC-MIX-01' })
  @Transform(normalizeCode)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Matches(CODE_PATTERN)
  code: string;

  @ApiProperty({ example: 'Mixer 01' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class CreateShiftDto {
  @ApiProperty()
  @IsUUID()
  workCenterId: string;

  @ApiProperty({ example: 'SHIFT-A' })
  @Transform(normalizeCode)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Matches(CODE_PATTERN)
  code: string;

  @ApiProperty({ example: 'Morning Shift' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: '06:00' })
  @Matches(TIME_PATTERN)
  startTime: string;

  @ApiProperty({ example: '14:00' })
  @Matches(TIME_PATTERN)
  endTime: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class ListSitesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  isActive?: boolean;
}

export class ListFactoriesQueryDto extends ListSitesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  siteId?: string;
}

export class ListProductionLinesQueryDto extends ListSitesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  factoryId?: string;
}

export class ListWorkCentersQueryDto extends ListSitesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  productionLineId?: string;
}

export class ListShiftsQueryDto extends ListSitesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  workCenterId?: string;
}

export class ShiftCalendarParamDto {
  @ApiProperty()
  @IsUUID()
  shiftId: string;

  @ApiProperty({ example: '2026-08-10' })
  @Matches(DATE_PATTERN)
  workingDate: string;
}

export class UpsertShiftCalendarDto {
  @ApiProperty({ example: 480 })
  @IsInt()
  @Min(1)
  capacityMinutes: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class ListShiftCalendarsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  shiftId?: string;

  @ApiPropertyOptional({ example: '2026-08-01' })
  @IsOptional()
  @Matches(DATE_PATTERN)
  fromDate?: string;

  @ApiPropertyOptional({ example: '2026-08-31' })
  @IsOptional()
  @Matches(DATE_PATTERN)
  toDate?: string;
}
