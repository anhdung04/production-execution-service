import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { NSProduction } from '~/common/enums';

export class ErpPullMaterialTransactionsQueryDto {
  @ApiPropertyOptional({ example: 'PO-20260802-ABCD1234' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  orderNo?: string;

  @ApiPropertyOptional({ enum: NSProduction.ETransactionType })
  @IsOptional()
  @IsEnum(NSProduction.ETransactionType)
  transactionType?: NSProduction.ETransactionType;

  @ApiPropertyOptional({
    description: 'Filter consumedAt >= from (ISO-8601)',
    example: '2026-08-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({
    description: 'Filter consumedAt <= to (ISO-8601)',
    example: '2026-08-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString()
  to?: string;

  @ApiPropertyOptional({
    description:
      'Incremental cursor: return rows after this transaction id (by createdDate, id)',
  })
  @IsOptional()
  @IsUUID()
  sinceId?: string;

  @ApiPropertyOptional({ example: 100, default: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number = 100;
}

export class ErpMaterialTransactionItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  externalId: string;

  @ApiProperty()
  orderNo: string;

  @ApiProperty()
  batchNumber: string;

  @ApiProperty()
  itemCode: string;

  @ApiProperty({ enum: NSProduction.ETransactionType })
  transactionType: NSProduction.ETransactionType;

  @ApiProperty()
  qty: number;

  @ApiProperty()
  uom: string;

  @ApiPropertyOptional()
  lotNumber: string | null;

  @ApiProperty()
  consumedAt: string;

  @ApiProperty()
  createdDate: string;
}

export class ErpPullMaterialTransactionsResponseDto {
  @ApiProperty()
  count: number;

  @ApiPropertyOptional({
    description: 'Pass as sinceId on next pull for incremental sync',
  })
  nextSinceId: string | null;

  @ApiProperty({ type: [ErpMaterialTransactionItemDto] })
  items: ErpMaterialTransactionItemDto[];
}
