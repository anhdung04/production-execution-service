import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class ScheduleBatchDto {
  @ApiProperty()
  @IsUUID()
  shiftCalendarId: string;

  @ApiProperty()
  @IsDateString()
  plannedStartAt: string;

  @ApiProperty()
  @IsDateString()
  plannedEndAt: string;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  priority?: number;
}

export class CreateProductionScheduleDto extends ScheduleBatchDto {
  @ApiProperty()
  @IsUUID()
  batchId: string;
}

export class ProductionLineScheduleQueryDto {
  @ApiProperty()
  @IsDateString()
  from: string;

  @ApiProperty()
  @IsDateString()
  to: string;
}
