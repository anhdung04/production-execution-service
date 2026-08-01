import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class ProcessOutboxQueryDto {
  @ApiPropertyOptional({
    example: 20,
    description: 'Max PENDING messages to process in one run',
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class ProcessOutboxResultItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  eventType: string;

  @ApiProperty()
  aggregateId: string;

  @ApiProperty({ enum: ['SENT', 'FAILED'] })
  status: 'SENT' | 'FAILED';

  @ApiPropertyOptional()
  error?: string;
}

export class ProcessOutboxResponseDto {
  @ApiProperty()
  processed: number;

  @ApiProperty()
  sent: number;

  @ApiProperty()
  failed: number;

  @ApiProperty({ type: [ProcessOutboxResultItemDto] })
  items: ProcessOutboxResultItemDto[];
}
