import { JwtService } from '@nestjs/jwt';
import { RoleService } from './role.service';
import { RoleRepo } from '~/domains/primary';
import { MES_ROLES, ROLE_SCOPES, PERMISSION_CODES } from '~/common/constants/roles';

describe('RoleService', () => {
  let service: RoleService;
  let jwtService: JwtService;
  let roleRepo: RoleRepo;

  const mockRoles = [
    {
      id: 'uuid-1',
      code: MES_ROLES.OPERATOR,
      name: 'Công Nhân Vận Hành',
      description: 'Operator role',
      scopes: [...ROLE_SCOPES[MES_ROLES.OPERATOR]],
      color: 'blue',
      isSystem: true,
      isActive: true,
      createdDate: new Date(),
    },
    {
      id: 'uuid-2',
      code: MES_ROLES.ADMIN,
      name: 'Quản Trị Viên',
      description: 'Admin role',
      scopes: [...ROLE_SCOPES[MES_ROLES.ADMIN]],
      color: 'red',
      isSystem: true,
      isActive: true,
      createdDate: new Date(),
    },
  ];

  beforeEach(() => {
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('mock-jwt-token-123'),
    } as unknown as JwtService;

    roleRepo = {
      find: jest.fn().mockResolvedValue(mockRoles),
      findOne: jest.fn().mockImplementation(({ where }) => {
        if (where?.code) {
          return Promise.resolve(mockRoles.find((r) => r.code === where.code) || null);
        }
        if (where?.id) {
          return Promise.resolve(mockRoles.find((r) => r.id === where.id) || null);
        }
        return Promise.resolve(null);
      }),
      create: jest.fn().mockImplementation((data) => ({ ...data, id: 'new-uuid' })),
      save: jest.fn().mockImplementation((entity) => Promise.resolve({ ...entity, id: entity.id || 'saved-uuid' })),
      remove: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
      createQueryBuilder: jest.fn().mockReturnValue({
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockRoles),
      }),
    } as unknown as RoleRepo;

    service = new RoleService(roleRepo, jwtService);
  });

  it('should return role matrix from database', async () => {
    const matrix = await service.getRoleMatrix();
    expect(matrix.roles).toHaveLength(2);
    expect(matrix.totalScopesCount).toBe(22);
    expect(matrix.domains.length).toBeGreaterThan(0);

    const adminRole = matrix.roles.find((r) => r.code === MES_ROLES.ADMIN);
    expect(adminRole).toBeDefined();
    expect(adminRole?.scopes).toContain(PERMISSION_CODES.PRODUCTION.MANAGE);
  });

  it('should list all 22 granular scopes', () => {
    const scopes = service.getAllScopes();
    expect(scopes).toHaveLength(22);
    expect(scopes.some((s) => s.scope === PERMISSION_CODES.PRODUCTION.VIEW)).toBe(true);
    expect(scopes.some((s) => s.scope === PERMISSION_CODES.QUALITY.APPROVE)).toBe(true);
    expect(scopes.some((s) => s.scope === PERMISSION_CODES.MOCK_SCADA.MANAGE)).toBe(true);
  });

  it('should generate a valid dev token for a database role', async () => {
    const res = await service.generateDevToken({
      role: MES_ROLES.ADMIN,
      email: 'admin@mes.factory',
    });

    expect(jwtService.signAsync).toHaveBeenCalled();
    expect(res.accessToken).toBe('mock-jwt-token-123');
    expect(res.user.role).toBe(MES_ROLES.ADMIN);
    expect(res.user.scopes).toContain(PERMISSION_CODES.PRODUCTION.MANAGE);
  });

  it('should create a custom role with valid scopes', async () => {
    const created = await service.createRole({
      code: 'CUSTOM_LEAD',
      name: 'Custom Lead',
      description: 'Custom description',
      scopes: [PERMISSION_CODES.PRODUCTION.VIEW, PERMISSION_CODES.QUALITY.VIEW],
      color: 'purple',
    });

    expect(roleRepo.save).toHaveBeenCalled();
    expect(created.code).toBe('CUSTOM_LEAD');
    expect(created.isSystem).toBe(false);
  });

  it('should reject creating role with invalid scope', async () => {
    await expect(
      service.createRole({
        code: 'INVALID_ROLE',
        name: 'Invalid',
        scopes: ['invalid:scope:name'],
      }),
    ).rejects.toThrow();
  });

  it('should prevent deleting system roles', async () => {
    await expect(service.deleteRole('uuid-2')).rejects.toThrow('Không thể xóa vai trò mặc định của hệ thống');
  });
});
