import { Body, Req, UseGuards, Ip, Headers } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DefController, DefGet, DefPost } from 'ape-nestjs-typeorm3-kit';
import { Request } from 'express';
import { AuthService } from './auth.service';
import {
  LoginRequestDto,
  LoginResponseDto,
  RefreshTokenRequestDto,
  RefreshTokenResponseDto,
  LogoutRequestDto,
} from './dto';
import { ClientAuthGuard } from '~/modules/@share/auth/client-auth.guard';
import { ClientPrincipal } from '~/modules/@share/auth/auth.types';

@ApiTags('Client - Authentication & Session Management')
@DefController('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @DefPost('login', {
    summary: 'Đăng nhập người dùng bằng Email và Mật khẩu (Cấp Access Token 15m + Refresh Token 30d)',
    bodyType: LoginRequestDto,
  })
  @ApiResponse({ status: 200, type: LoginResponseDto })
  async login(
    @Body() dto: LoginRequestDto,
    @Ip() ipAddress: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<LoginResponseDto> {
    return this.authService.login(dto, ipAddress, userAgent);
  }

  @DefPost('refresh', {
    summary: 'Làm mới Access Token thông qua Refresh Token (Token Rotation)',
    bodyType: RefreshTokenRequestDto,
  })
  @ApiResponse({ status: 200, type: RefreshTokenResponseDto })
  async refresh(
    @Body() dto: RefreshTokenRequestDto,
    @Ip() ipAddress: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<RefreshTokenResponseDto> {
    return this.authService.refresh(dto, ipAddress, userAgent);
  }

  @DefPost('logout', {
    summary: 'Đăng xuất tài khoản và thu hồi Refresh Token trên máy chủ',
    bodyType: LogoutRequestDto,
  })
  @ApiResponse({ status: 200 })
  async logout(
    @Body() dto: LogoutRequestDto,
  ): Promise<{ success: boolean; message: string }> {
    return this.authService.logout(dto);
  }

  @DefGet('me', {
    summary: 'Lấy thông tin tài khoản và danh sách quyền hạn hiện tại',
  })
  @UseGuards(ClientAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiResponse({ status: 200 })
  async getMe(@Req() request: Request) {
    const principal = request.user as ClientPrincipal;
    return this.authService.getMe(principal.sub);
  }
}
