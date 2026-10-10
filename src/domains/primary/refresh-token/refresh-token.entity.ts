import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index } from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';

@Entity('refresh_token')
export class RefreshTokenEntity extends PrimaryBaseEntity {
  @ApiProperty({ description: 'ID người dùng sở hữu phiên token này' })
  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ApiProperty({ description: 'Mã băm SHA-256 của Refresh Token (Bảo vệ bí mật chuỗi token)' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  tokenHash: string;

  @ApiProperty({ description: 'Thời điểm Refresh Token hết hạn' })
  @Index()
  @Column({ type: 'timestamp with time zone' })
  expiresAt: Date;

  @ApiPropertyOptional({ description: 'Thời điểm bị thu hồi/đăng xuất (nếu có)' })
  @Index()
  @Column({ type: 'timestamp with time zone', nullable: true })
  revokedAt?: Date | null;

  @ApiPropertyOptional({ description: 'User-Agent của client' })
  @Column({ type: 'varchar', length: 500, nullable: true })
  userAgent?: string | null;

  @ApiPropertyOptional({ description: 'Địa chỉ IP của client' })
  @Column({ type: 'varchar', length: 64, nullable: true })
  ipAddress?: string | null;
}
