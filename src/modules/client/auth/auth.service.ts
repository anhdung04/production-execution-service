import {
  Injectable,
  UnauthorizedException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { RoleRepo, UserRepo, RefreshTokenRepo } from '~/domains/primary';
import { MES_ROLES, ROLE_SCOPES } from '~/common/constants/roles';
import {
  LoginRequestDto,
  LoginResponseDto,
  RefreshTokenRequestDto,
  RefreshTokenResponseDto,
  LogoutRequestDto,
} from './dto';

const ACCESS_TOKEN_EXPIRY_SECONDS = 900; // 15 phút
const REFRESH_TOKEN_EXPIRY_DAYS = 30; // 30 ngày

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userRepo: UserRepo,
    private readonly roleRepo: RoleRepo,
    private readonly refreshTokenRepo: RefreshTokenRepo,
    private readonly jwtService: JwtService,
  ) {}

  async onModuleInit() {
    await this.seedDefaultUsers();
  }

  /**
   * Đăng nhập người dùng bằng Email và Mật khẩu
   */
  async login(
    dto: LoginRequestDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<LoginResponseDto> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.userRepo.findOne({ where: { email } });

    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên.',
      );
    }

    // Lấy Scopes thực tế từ Role trong Database
    const role = await this.roleRepo.findOne({
      where: { code: user.roleCode, isActive: true },
    });
    const scopes = this.resolveUserScopes(user.roleCode, role?.scopes);

    // Tạo Access Token (15 phút)
    const jwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.roleCode,
      scopes,
    };

    const accessToken = await this.jwtService.signAsync(jwtPayload, {
      expiresIn: ACCESS_TOKEN_EXPIRY_SECONDS,
    });

    // Tạo Opaque Refresh Token (30 ngày)
    const rawRefreshToken = this.generateOpaqueToken();
    const tokenHash = this.hashToken(rawRefreshToken);
    const expiresAt = new Date(
      Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
    );

    await this.refreshTokenRepo.save({
      userId: user.id!,
      tokenHash,
      expiresAt,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
    });

    // Cập nhật lastLoginAt
    await this.userRepo.update(user.id!, { lastLoginAt: new Date() });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      tokenType: 'Bearer',
      expiresIn: ACCESS_TOKEN_EXPIRY_SECONDS,
      user: {
        id: user.id!,
        email: user.email,
        fullName: user.fullName,
        role: user.roleCode,
        scopes,
        factoryId: user.factoryId,
      },
    };
  }

  /**
   * Xoay vòng Refresh Token để nhận cặp Token mới
   */
  async refresh(
    dto: RefreshTokenRequestDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<RefreshTokenResponseDto> {
    const tokenHash = this.hashToken(dto.refreshToken);
    const tokenSession = await this.refreshTokenRepo.findOne({
      where: { tokenHash },
    });

    if (!tokenSession) {
      throw new UnauthorizedException('Refresh token không hợp lệ hoặc không tồn tại');
    }

    if (tokenSession.revokedAt) {
      this.logger.warn(
        `Phát hiện hành vi sử dụng lại token đã thu hồi (Reuse Attempt) của user: ${tokenSession.userId}`,
      );
      throw new UnauthorizedException('Refresh token đã bị thu hồi');
    }

    if (new Date() > new Date(tokenSession.expiresAt)) {
      throw new UnauthorizedException('Refresh token đã hết hạn');
    }

    const user = await this.userRepo.findOne({
      where: { id: tokenSession.userId },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Người dùng không hợp lệ hoặc đã bị khóa');
    }

    // Token Rotation: Thu hồi token cũ
    await this.refreshTokenRepo.update(tokenSession.id!, {
      revokedAt: new Date(),
    });

    // Lấy Scopes mới nhất từ DB Role
    const role = await this.roleRepo.findOne({
      where: { code: user.roleCode, isActive: true },
    });
    const scopes = this.resolveUserScopes(user.roleCode, role?.scopes);

    // Cấp Access Token mới
    const jwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.roleCode,
      scopes,
    };
    const newAccessToken = await this.jwtService.signAsync(jwtPayload, {
      expiresIn: ACCESS_TOKEN_EXPIRY_SECONDS,
    });

    // Cấp Refresh Token mới
    const newRawRefreshToken = this.generateOpaqueToken();
    const newTokenHash = this.hashToken(newRawRefreshToken);
    const expiresAt = new Date(
      Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
    );

    await this.refreshTokenRepo.save({
      userId: user.id!,
      tokenHash: newTokenHash,
      expiresAt,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRawRefreshToken,
      tokenType: 'Bearer',
      expiresIn: ACCESS_TOKEN_EXPIRY_SECONDS,
      user: {
        id: user.id!,
        email: user.email,
        fullName: user.fullName,
        role: user.roleCode,
        scopes,
        factoryId: user.factoryId,
      },
    };
  }

  /**
   * Đăng xuất người dùng và thu hồi Refresh Token
   */
  async logout(dto: LogoutRequestDto): Promise<{ success: boolean; message: string }> {
    if (dto.refreshToken) {
      const tokenHash = this.hashToken(dto.refreshToken);
      await this.refreshTokenRepo.update(
        { tokenHash },
        { revokedAt: new Date() },
      );
    }
    return { success: true, message: 'Đăng xuất thành công' };
  }

  /**
   * Lấy thông tin tài khoản người dùng hiện tại
   */
  async getMe(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Người dùng không tồn tại');
    }

    const role = await this.roleRepo.findOne({
      where: { code: user.roleCode, isActive: true },
    });
    const scopes = this.resolveUserScopes(user.roleCode, role?.scopes);

    return {
      id: user.id!,
      email: user.email,
      fullName: user.fullName,
      role: user.roleCode,
      scopes,
      factoryId: user.factoryId,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
    };
  }

  /**
   * Helper giải quyết danh sách Scopes dạng string array có thể mutate
   */
  private resolveUserScopes(
    roleCode: string,
    roleRecordScopes?: string[],
  ): string[] {
    if (Array.isArray(roleRecordScopes) && roleRecordScopes.length > 0) {
      return [...roleRecordScopes];
    }
    const staticScopes =
      ROLE_SCOPES[roleCode as keyof typeof ROLE_SCOPES];
    return staticScopes ? [...staticScopes] : [];
  }

  /**
   * Sinh chuỗi ngẫu nhiên bí mật cho Refresh Token
   */
  private generateOpaqueToken(): string {
    return crypto.randomBytes(40).toString('hex');
  }

  /**
   * Mã băm SHA-256 để lưu token an toàn trong cơ sở dữ liệu
   */
  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * Khởi tạo tài khoản demo mặc định ban đầu
   */
  private async seedDefaultUsers(): Promise<void> {
    const defaultPasswordHash = await bcrypt.hash('Mes@123', 10);
    const seedUsers = [
      {
        email: 'admin@mes.local',
        fullName: 'Quản Trị Viên Hệ Thống',
        roleCode: MES_ROLES.ADMIN,
      },
      {
        email: 'supervisor@mes.local',
        fullName: 'Giám Sát Sản Xuất Ca 1',
        roleCode: MES_ROLES.SUPERVISOR,
      },
      {
        email: 'operator@mes.local',
        fullName: 'Công Nhân Vận Hành Máy',
        roleCode: MES_ROLES.OPERATOR,
      },
      {
        email: 'quality@mes.local',
        fullName: 'Chuyên Viên Kiểm Soát QA/QC',
        roleCode: MES_ROLES.QUALITY,
      },
    ];

    for (const seed of seedUsers) {
      const existing = await this.userRepo.findOne({
        where: { email: seed.email },
      });
      if (!existing) {
        await this.userRepo.save({
          email: seed.email,
          fullName: seed.fullName,
          passwordHash: defaultPasswordHash,
          roleCode: seed.roleCode,
          isActive: true,
        });
        this.logger.log(`Đã khởi tạo tài khoản mặc định: ${seed.email} (Mật khẩu: Mes@123)`);
      }
    }
  }
}
