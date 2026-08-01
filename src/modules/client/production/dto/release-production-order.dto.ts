import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NSOutbox, NSProduction } from '~/common/enums';

export class ReleaseProductionOrderResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  orderNo: string;

  @ApiProperty({ enum: NSProduction.EOrderStatus })
  status: NSProduction.EOrderStatus;

  @ApiProperty()
  isFrozen: boolean;

  @ApiProperty()
  releasedAt: Date;

  @ApiProperty({ enum: NSProduction.EDispatchStatus })
  scadaDispatchStatus: NSProduction.EDispatchStatus;

  @ApiProperty()
  outboxMessageId: string;

  @ApiProperty({ enum: NSOutbox.EEventType })
  outboxEventType: string;

  @ApiProperty({ enum: NSOutbox.EStatus })
  outboxStatus: NSOutbox.EStatus;

  @ApiPropertyOptional()
  batchCount?: number;
}
