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
  Min,
} from 'class-validator';
import { NSApproval } from '~/common/enums';

export class DecideApprovalDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class ListApprovalsQueryDto {
  @ApiPropertyOptional({ enum: NSApproval.EStatus })
  @IsOptional()
  @IsEnum(NSApproval.EStatus)
  status?: NSApproval.EStatus;

  @ApiPropertyOptional({ enum: NSApproval.EType })
  @IsOptional()
  @IsEnum(NSApproval.EType)
  approvalType?: NSApproval.EType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subjectType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  subjectId?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
