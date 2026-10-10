import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenRequestDto {
  @ApiProperty({ description: 'Refresh Token đã được cấp khi đăng nhập' })
  @IsString()
  @IsNotEmpty({ message: 'Refresh token là bắt buộc' })
  refreshToken: string;
}

export class LogoutRequestDto {
  @ApiProperty({ description: 'Refresh Token cần thu hồi khi đăng xuất' })
  @IsString()
  @IsNotEmpty({ message: 'Refresh token là bắt buộc' })
  refreshToken: string;
}
