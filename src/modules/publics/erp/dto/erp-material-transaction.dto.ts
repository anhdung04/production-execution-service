import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { NSErp, NSProduction } from '~/common/enums';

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

  @ApiPropertyOptional({
    description:
      'When true (default), claim pulled rows as EXPORTED. When false, read-only snapshot.',
    default: true,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  claim?: boolean = true;

  @ApiPropertyOptional({
    enum: NSErp.EMaterialTransactionExportStatus,
    description:
      'Filter by export status. Default when claim=true: PENDING+FAILED only.',
  })
  @IsOptional()
  @IsEnum(NSErp.EMaterialTransactionExportStatus)
  exportStatus?: NSErp.EMaterialTransactionExportStatus;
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

  @ApiProperty({ enum: NSErp.EMaterialTransactionExportStatus })
  exportStatus: NSErp.EMaterialTransactionExportStatus;

  @ApiPropertyOptional()
  exportedAt: string | null;

  @ApiPropertyOptional()
  erpDocumentRef: string | null;

  @ApiPropertyOptional()
  erpAckAt: string | null;

  @ApiPropertyOptional()
  exportError: string | null;

  @ApiPropertyOptional()
  erpReconciledAt: string | null;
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

export class ErpAckMaterialTransactionItemDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @ApiPropertyOptional({ example: 'ERP-INV-20260823-001' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  erpDocumentRef?: string;
}

export class ErpAckMaterialTransactionsDto {
  @ApiProperty({ type: [ErpAckMaterialTransactionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ErpAckMaterialTransactionItemDto)
  items: ErpAckMaterialTransactionItemDto[];
}

export class ErpFailMaterialTransactionItemDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  error: string;
}

export class ErpFailMaterialTransactionsDto {
  @ApiProperty({ type: [ErpFailMaterialTransactionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ErpFailMaterialTransactionItemDto)
  items: ErpFailMaterialTransactionItemDto[];
}

export class ErpReconcileMaterialTransactionItemDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class ErpReconcileMaterialTransactionsDto {
  @ApiProperty({ type: [ErpReconcileMaterialTransactionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ErpReconcileMaterialTransactionItemDto)
  items: ErpReconcileMaterialTransactionItemDto[];
}

export class ErpRetryMaterialTransactionsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  ids: string[];
}

export class ErpMaterialTransactionMutationResultDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: NSErp.EMaterialTransactionExportStatus })
  exportStatus: NSErp.EMaterialTransactionExportStatus;
}

export class ErpMaterialTransactionMutationResponseDto {
  @ApiProperty()
  count: number;

  @ApiProperty({ type: [ErpMaterialTransactionMutationResultDto] })
  items: ErpMaterialTransactionMutationResultDto[];
}
