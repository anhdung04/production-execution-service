import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({
    example: 'LINE_LEAD',
    description: 'Mã định danh vai trò (viết hoa, không dấu, dùng dấu gạch dưới)',
  })
  @IsNotEmpty({ message: 'Mã vai trò không được để trống' })
  @IsString()
  @MaxLength(64)
  @Matches(/^[A-Z0-9_-]+$/, {
    message: 'Mã vai trò chỉ bao gồm chữ cái in hoa, số, dấu gạch dưới hoặc gạch nối (ví dụ: LINE_LEAD, PACKING_QC)',
  })
  code: string;

  @ApiProperty({
    example: 'Trưởng Chuyền Sản Xuất',
    description: 'Tên hiển thị của vai trò',
  })
  @IsNotEmpty({ message: 'Tên vai trò không được để trống' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({
    example: 'Chịu trách nhiệm vận hành chuyền, kiểm tra thiết bị và giám sát công nhân.',
    description: 'Mô tả vai trò',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    example: ['production:read', 'production:manage', 'material:read'],
    description: 'Danh sách các scopes được cấp',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopes?: string[];

  @ApiPropertyOptional({
    example: 'blue',
    description: 'Mã màu hiển thị (blue, green, purple, red, cyan, orange, gold)',
  })
  @IsOptional()
  @IsString()
  color?: string;
}
