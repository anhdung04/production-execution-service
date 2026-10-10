import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude } from 'class-transformer';
import { Column, Entity, Index } from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';

@Entity('user')
export class UserEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'admin@mes.local', description: 'Email đăng nhập duy nhất' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Exclude()
  @Column({ type: 'varchar', length: 255 })
  passwordHash: string;

  @ApiProperty({ example: 'Quản Trị Viên Hệ Thống', description: 'Họ và tên người dùng' })
  @Column({ type: 'varchar', length: 255 })
  fullName: string;

  @ApiProperty({ example: 'MES_ADMIN', description: 'Mã vai trò gán cho người dùng' })
  @Index()
  @Column({ type: 'varchar', length: 64 })
  roleCode: string;

  @ApiPropertyOptional({ example: null, description: 'ID Nhà máy trực thuộc (hỗ trợ phân quyền nhà máy)' })
  @Index()
  @Column({ type: 'varchar', length: 64, nullable: true })
  factoryId?: string | null;

  @ApiProperty({ example: true, description: 'Trạng thái hoạt động của tài khoản' })
  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ApiPropertyOptional({ description: 'Thời điểm đăng nhập gần nhất' })
  @Column({ type: 'timestamp with time zone', nullable: true })
  lastLoginAt?: Date | null;
}
