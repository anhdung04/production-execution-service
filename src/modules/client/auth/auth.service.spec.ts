import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UserRepo, RoleRepo, RefreshTokenRepo } from '~/domains/primary';
import { MES_ROLES } from '~/common/constants/roles';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('mocked-hashed-password'),
  compare: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let userRepoMock: any;
  let roleRepoMock: any;
  let refreshTokenRepoMock: any;
  let jwtServiceMock: any;

  const sampleUser = {
    id: 'user-uuid-1',
    email: 'admin@mes.local',
    fullName: 'Quản Trị Viên',
    passwordHash: 'mocked-hashed-password',
    roleCode: MES_ROLES.ADMIN,
    isActive: true,
    factoryId: null,
  };

  const sampleRole = {
    id: 'role-uuid-1',
    code: MES_ROLES.ADMIN,
    name: 'Administrator',
    scopes: ['production:read', 'production:manage'],
    isActive: true,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    userRepoMock = {
      findOne: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    };

    roleRepoMock = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    refreshTokenRepoMock = {
      findOne: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    };

    jwtServiceMock = {
      signAsync: jest.fn().mockResolvedValue('mock-access-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserRepo, useValue: userRepoMock },
        { provide: RoleRepo, useValue: roleRepoMock },
        { provide: RefreshTokenRepo, useValue: refreshTokenRepoMock },
        { provide: JwtService, useValue: jwtServiceMock },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('should successfully authenticate user with valid credentials and return tokens', async () => {
      userRepoMock.findOne.mockResolvedValue(sampleUser);
      roleRepoMock.findOne.mockResolvedValue(sampleRole);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login({
        email: 'admin@mes.local',
        password: 'Mes@123',
      });

      expect(result.accessToken).toBe('mock-access-token');
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe('admin@mes.local');
      expect(result.user.role).toBe(MES_ROLES.ADMIN);
      expect(refreshTokenRepoMock.save).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when email does not exist', async () => {
      userRepoMock.findOne.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'unknown@mes.local',
          password: 'Mes@123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when password is incorrect', async () => {
      userRepoMock.findOne.mockResolvedValue(sampleUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({
          email: 'admin@mes.local',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when account is inactive', async () => {
      userRepoMock.findOne.mockResolvedValue({
        ...sampleUser,
        isActive: false,
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(
        service.login({
          email: 'admin@mes.local',
          password: 'Mes@123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('should rotate refresh token and issue new token pair', async () => {
      const sampleSession = {
        id: 'session-uuid-1',
        userId: 'user-uuid-1',
        tokenHash: 'hashed-token',
        expiresAt: new Date(Date.now() + 86400000),
        revokedAt: null,
      };

      refreshTokenRepoMock.findOne.mockResolvedValue(sampleSession);
      userRepoMock.findOne.mockResolvedValue(sampleUser);
      roleRepoMock.findOne.mockResolvedValue(sampleRole);

      const result = await service.refresh({
        refreshToken: 'valid-refresh-token',
      });

      expect(result.accessToken).toBe('mock-access-token');
      expect(result.refreshToken).toBeDefined();
      expect(refreshTokenRepoMock.update).toHaveBeenCalledWith(
        'session-uuid-1',
        expect.objectContaining({ revokedAt: expect.any(Date) }),
      );
      expect(refreshTokenRepoMock.save).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if refresh token is revoked', async () => {
      refreshTokenRepoMock.findOne.mockResolvedValue({
        id: 'session-uuid-1',
        userId: 'user-uuid-1',
        tokenHash: 'hashed-token',
        expiresAt: new Date(Date.now() + 86400000),
        revokedAt: new Date(),
      });

      await expect(
        service.refresh({ refreshToken: 'revoked-token' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should mark refresh token as revoked', async () => {
      refreshTokenRepoMock.update.mockResolvedValue({ affected: 1 });

      const result = await service.logout({
        refreshToken: 'any-refresh-token',
      });

      expect(result.success).toBe(true);
      expect(refreshTokenRepoMock.update).toHaveBeenCalled();
    });
  });
});
