import { ApiProperty } from '@nestjs/swagger';

export class AuthUserDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'admin@mes.local' })
  email: string;

  @ApiProperty({ example: 'Quản Trị Viên Hệ Thống' })
  fullName: string;

  @ApiProperty({ example: 'MES_ADMIN' })
  role: string;

  @ApiProperty({
    example: ['production:read', 'production:manage'],
    isArray: true,
  })
  scopes: string[];

  @ApiProperty({ example: null, nullable: true })
  factoryId?: string | null;
}

export class LoginResponseDto {
  @ApiProperty({ description: 'Short-lived JWT Access Token (15 phút)' })
  accessToken: string;

  @ApiProperty({ description: 'Opaque Refresh Token (30 ngày)' })
  refreshToken: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: string;

  @ApiProperty({ example: 900, description: 'Thời gian hết hạn của Access Token (tính bằng giây)' })
  expiresIn: number;

  @ApiProperty({ type: AuthUserDto, description: 'Thông tin tài khoản đã đăng nhập' })
  user: AuthUserDto;
}

export class RefreshTokenResponseDto {
  @ApiProperty({ description: 'Access Token mới' })
  accessToken: string;

  @ApiProperty({ description: 'Refresh Token mới (Rotated)' })
  refreshToken: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: string;

  @ApiProperty({ example: 900 })
  expiresIn: number;

  @ApiProperty({ type: AuthUserDto })
  user: AuthUserDto;
}
