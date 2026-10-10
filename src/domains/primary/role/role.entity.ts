import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index } from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';

@Entity('role')
export class RoleEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'MES_SUPERVISOR', description: 'Mã định danh vai trò (Unique)' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  code: string;

  @ApiProperty({ example: 'Trưởng Ca / Giám Sát Sản Xuất', description: 'Tên hiển thị của vai trò' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiPropertyOptional({ example: 'Điều hành kế hoạch sản xuất, gán chuyền, kích hoạt mẻ...', description: 'Mô tả vai trò' })
  @Column({ type: 'varchar', length: 500, nullable: true })
  description?: string | null;

  @ApiProperty({
    example: ['production:read', 'production:manage', 'material:read'],
    description: 'Danh sách các scopes được cấp cho vai trò',
    isArray: true,
  })
  @Column({ type: 'jsonb', default: () => "'[]'" })
  scopes: string[];

  @ApiProperty({ example: 'green', description: 'Mã màu hiển thị (blue, green, purple, red, cyan, orange, gold)' })
  @Column({ type: 'varchar', length: 32, default: 'blue' })
  color: string;

  @ApiProperty({ example: false, description: 'Đánh dấu vai trò hệ thống không được xóa' })
  @Column({ type: 'boolean', default: false })
  isSystem: boolean;

  @ApiProperty({ example: true, description: 'Trạng thái hoạt động' })
  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
