import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { NSOutbox } from '~/common/enums';

export class ListOutboxQueryDto {
  @ApiPropertyOptional({ enum: NSOutbox.EStatus })
  @IsOptional()
  @IsEnum(NSOutbox.EStatus)
  status?: NSOutbox.EStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  eventType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  aggregateId?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageIndex?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;
}

export class OutboxIdParamDto {
  @ApiProperty()
  @IsUUID()
  id: string;
}

export class OutboxOperationalItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  eventType: string;

  @ApiProperty()
  aggregateType: string;

  @ApiProperty()
  aggregateId: string;

  @ApiProperty({ enum: NSOutbox.EStatus })
  status: NSOutbox.EStatus;

  @ApiProperty()
  attempts: number;

  @ApiPropertyOptional()
  lastError: string | null;

  @ApiPropertyOptional()
  nextAttemptAt: Date | null;

  @ApiPropertyOptional()
  lockedAt: Date | null;

  @ApiPropertyOptional()
  deadLetteredAt: Date | null;

  @ApiPropertyOptional()
  processedAt: Date | null;

  @ApiProperty()
  createdDate: Date;
}

export class ListOutboxResponseDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  pageIndex: number;

  @ApiProperty()
  pageSize: number;

  @ApiProperty({ type: [OutboxOperationalItemDto] })
  items: OutboxOperationalItemDto[];
}

export class RetryOutboxResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: NSOutbox.EStatus })
  status: NSOutbox.EStatus;
}
