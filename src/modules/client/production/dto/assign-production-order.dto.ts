import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignProductionOrderDto {
  @ApiProperty()
  @IsUUID()
  siteId: string;

  @ApiProperty()
  @IsUUID()
  factoryId: string;

  @ApiProperty()
  @IsUUID()
  productionLineId: string;

  @ApiProperty()
  @IsUUID()
  workCenterId: string;

  @ApiProperty()
  @IsUUID()
  shiftId: string;
}
