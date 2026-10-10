import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateRoleDto {
  @ApiPropertyOptional({
    example: 'Trưởng Chuyền Sản Xuất Cấp Cao',
    description: 'Tên hiển thị của vai trò',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({
    example: 'Chịu trách nhiệm toàn bộ chuyền sản xuất và báo cáo ca trực.',
    description: 'Mô tả vai trò',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    example: ['production:read', 'production:manage', 'material:read', 'quality:read'],
    description: 'Danh sách các scopes được cấp',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopes?: string[];

  @ApiPropertyOptional({
    example: 'purple',
    description: 'Mã màu hiển thị',
  })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Trạng thái hoạt động',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
