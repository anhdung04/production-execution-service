import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class ReconcileBatchDto {
  @ApiPropertyOptional({
    description: 'Required when force=true overrides under-plan reported qty',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;

  @ApiPropertyOptional({
    description:
      'Allow reconcile when good+reject+scrap < planQty (note required)',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}
