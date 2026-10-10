import {
  Injectable,
  OnModuleInit,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { ILike } from 'typeorm';
import {
  MES_ROLES,
  MesRole,
  ROLE_SCOPES,
  PERMISSION_CODES,
  isKnownRole,
} from '~/common/constants/roles';
import { RoleEntity, RoleRepo } from '~/domains/primary';
import {
  RoleMatrixResponseDto,
  RoleDefinitionDto,
  ScopeDefinitionDto,
  RoleDomainGroupDto,
  DevTokenRequestDto,
  DevTokenResponseDto,
  CurrentPrincipalDto,
  CreateRoleDto,
  UpdateRoleDto,
  QueryRoleDto,
} from './dto';
import { ClientPrincipal } from '~/modules/@share/auth/auth.types';

@Injectable()
export class RoleService implements OnModuleInit {
  private readonly logger = new Logger(RoleService.name);

  constructor(
    @InjectRepo(RoleRepo)
    private readonly roleRepo: RoleRepo,
    private readonly jwtService: JwtService,
  ) {}

  public readonly scopeDefinitions: ScopeDefinitionDto[] = [
    // Production
    {
      scope: PERMISSION_CODES.PRODUCTION.VIEW,
      domain: 'production',
      domainLabel: 'Sản Xuất & Vận Hành',
      name: 'Xem thông tin sản xuất',
      description: 'Xem danh sách lệnh sản xuất, danh sách mẻ và tiến độ thực tế',
      action: 'read',
    },
    {
      scope: PERMISSION_CODES.PRODUCTION.MANAGE,
      domain: 'production',
      domainLabel: 'Sản Xuất & Vận Hành',
      name: 'Điều hành & Chạy sản xuất',
      description: 'Tạo lệnh sản xuất, kích hoạt mẻ, bắt đầu/tạm dừng/hoàn thành sản xuất',
      action: 'manage',
    },

    // Material
    {
      scope: PERMISSION_CODES.MATERIAL.VIEW,
      domain: 'material',
      domainLabel: 'Quản Lý Vật Tư & Cấp Phát',
      name: 'Xem yêu cầu & Tồn kho vật tư',
      description: 'Tra cứu phiếu yêu cầu vật tư, danh sách lô cấp phát và tiêu hao',
      action: 'read',
    },
    {
      scope: PERMISSION_CODES.MATERIAL.MANAGE,
      domain: 'material',
      domainLabel: 'Quản Lý Vật Tư & Cấp Phát',
      name: 'Chuẩn bị & Soạn vật tư',
      description: 'Tạo phiếu xuất vật tư, chuẩn bị nguyên vật liệu cho chuyền sản xuất',
      action: 'manage',
    },
    {
      scope: PERMISSION_CODES.MATERIAL.APPROVE,
      domain: 'material',
      domainLabel: 'Quản Lý Vật Tư & Cấp Phát',
      name: 'Phê duyệt cấp phát vật tư',
      description: 'Phê duyệt xuất cấp vật tư đặc biệt hoặc vượt định mức cho sản xuất',
      action: 'approve',
    },

    // Recipe & Routing
    {
      scope: PERMISSION_CODES.RECIPE.VIEW,
      domain: 'recipe',
      domainLabel: 'Công Thức & Quy Trình (BOM & Routing)',
      name: 'Xem công thức & Quy trình',
      description: 'Xem các phiên bản công thức sản xuất, BOM và quy trình định tuyến',
      action: 'read',
    },
    {
      scope: PERMISSION_CODES.RECIPE.MANAGE,
      domain: 'recipe',
      domainLabel: 'Công Thức & Quy Trình (BOM & Routing)',
      name: 'Quản lý công thức sản xuất',
      description: 'Tạo mới, chỉnh sửa thông số công thức, bước công nghệ',
      action: 'manage',
    },
    {
      scope: PERMISSION_CODES.RECIPE.APPROVE,
      domain: 'recipe',
      domainLabel: 'Công Thức & Quy Trình (BOM & Routing)',
      name: 'Phê duyệt phiên bản công thức',
      description: 'Phê duyệt ban hành và áp dụng công thức mới cho xưởng',
      action: 'approve',
    },

    // Quality
    {
      scope: PERMISSION_CODES.QUALITY.VIEW,
      domain: 'quality',
      domainLabel: 'Quản Lý Chất Lượng (QA/QC)',
      name: 'Xem hồ sơ kiểm tra chất lượng',
      description: 'Tra cứu kế hoạch kiểm tra chất lượng, phiếu kiểm và lịch sử lỗi',
      action: 'read',
    },
    {
      scope: PERMISSION_CODES.QUALITY.MANAGE,
      domain: 'quality',
      domainLabel: 'Quản Lý Chất Lượng (QA/QC)',
      name: 'Thực hiện kiểm tra & Lập phiếu NC',
      description: 'Ghi nhận kết quả kiểm tra QC, lập biên bản sự không phù hợp (NC)',
      action: 'manage',
    },
    {
      scope: PERMISSION_CODES.QUALITY.APPROVE,
      domain: 'quality',
      domainLabel: 'Quản Lý Chất Lượng (QA/QC)',
      name: 'Phê duyệt thả lô & Xử lý NC',
      description: 'Phê duyệt xuất xưởng mẻ sản phẩm (Quality Release) và duyệt xử lý NC',
      action: 'approve',
    },

    // Organization
    {
      scope: PERMISSION_CODES.ORGANIZATION.VIEW,
      domain: 'organization',
      domainLabel: 'Cơ Cấu Tổ Chức Nhà Máy (ISA-95)',
      name: 'Xem cấu trúc xưởng & Lịch ca',
      description: 'Xem Site, Factory, Line, Work Center và lịch phân ca làm việc',
      action: 'read',
    },
    {
      scope: PERMISSION_CODES.ORGANIZATION.MANAGE,
      domain: 'organization',
      domainLabel: 'Cơ Cấu Tổ Chức Nhà Máy (ISA-95)',
      name: 'Cấu hình nhà máy & Ca kíp',
      description: 'Thêm/sửa Site, Line, Work Center và tạo lịch ca làm việc định kỳ',
      action: 'manage',
    },

    // Schedule
    {
      scope: PERMISSION_CODES.SCHEDULE.VIEW,
      domain: 'schedule',
      domainLabel: 'Kế Hoạch & Lịch Biểu Sản Xuất',
      name: 'Xem lịch biểu chuyền máy',
      description: 'Tra cứu kế hoạch điều độ và lịch trình gán mẻ theo chuyền',
      action: 'read',
    },
    {
      scope: PERMISSION_CODES.SCHEDULE.MANAGE,
      domain: 'schedule',
      domainLabel: 'Kế Hoạch & Lịch Biểu Sản Xuất',
      name: 'Điều độ & Phân bổ lịch sản xuất',
      description: 'Tạo kế hoạch phân bổ mẻ vào ca làm việc và dây chuyền cụ thể',
      action: 'manage',
    },

    // Traceability
    {
      scope: PERMISSION_CODES.TRACEABILITY.VIEW,
      domain: 'traceability',
      domainLabel: 'Truy Xuất Nguồn Gốc (Traceability)',
      name: 'Truy xuất nguồn gốc xuôi/ngược',
      description: 'Tra cứu cây phả hệ lô hàng, nguồn gốc vật tư và phân phối thành phẩm',
      action: 'read',
    },

    // Approval
    {
      scope: PERMISSION_CODES.APPROVAL.VIEW,
      domain: 'approval',
      domainLabel: 'Quy Trình Phê Duyệt (Approvals)',
      name: 'Xem yêu cầu phê duyệt',
      description: 'Xem danh sách các yêu cầu chờ phê duyệt trong hệ thống',
      action: 'read',
    },
    {
      scope: PERMISSION_CODES.APPROVAL.DECIDE,
      domain: 'approval',
      domainLabel: 'Quy Trình Phê Duyệt (Approvals)',
      name: 'Ra quyết định phê duyệt/từ chối',
      description: 'Thực hiện phê duyệt hoặc từ chối các yêu cầu vận hành sản xuất',
      action: 'decide',
    },

    // Audit
    {
      scope: PERMISSION_CODES.AUDIT.VIEW,
      domain: 'audit',
      domainLabel: 'Kiểm Toán & Nhật Ký (Audit Logs)',
      name: 'Xem nhật ký kiểm toán hệ thống',
      description: 'Tra cứu vết thay đổi dữ liệu, hành động của người dùng và hệ thống',
      action: 'read',
    },

    // Outbox & Integration
    {
      scope: PERMISSION_CODES.OUTBOX.VIEW,
      domain: 'outbox',
      domainLabel: 'Đồng Bộ & Tích Hợp (Integration Outbox)',
      name: 'Xem hàng đợi đồng bộ ERP',
      description: 'Tra cứu các thông điệp outbox đồng bộ với ERP/SCADA',
      action: 'read',
    },
    {
      scope: PERMISSION_CODES.OUTBOX.MANAGE,
      domain: 'outbox',
      domainLabel: 'Đồng Bộ & Tích Hợp (Integration Outbox)',
      name: 'Xử lý & Thử lại outbox',
      description: 'Kích hoạt retry hoặc xử lý các bản tin tích hợp bị lỗi',
      action: 'manage',
    },

    // Mock SCADA
    {
      scope: PERMISSION_CODES.MOCK_SCADA.MANAGE,
      domain: 'mock-scada',
      domainLabel: 'Mô Phỏng Tầng Xưởng (Shop Floor Mock SCADA)',
      name: 'Mô phỏng tín hiệu SCADA/PLC',
      description: 'Gửi tín hiệu mô phỏng máy chạy, tiêu hao và hoàn thành mẻ từ xưởng',
      action: 'manage',
    },
  ];

  private readonly validScopeSet = new Set<string>(
    this.scopeDefinitions.map((s) => s.scope),
  );

  private readonly defaultRoleMetadata: Record<
    MesRole,
    { name: string; description: string; color: string }
  > = {
    [MES_ROLES.OPERATOR]: {
      name: 'Công Nhân Vận Hành (Operator)',
      description:
        'Thực hiện các thao tác vận hành trên chuyền sản xuất, ghi nhận tiêu hao vật tư và xem tiến độ mẻ.',
      color: 'blue',
    },
    [MES_ROLES.SUPERVISOR]: {
      name: 'Trưởng Ca / Giám Sát Sản Xuất (Supervisor)',
      description:
        'Điều hành kế hoạch sản xuất, gán chuyền, kích hoạt mẻ, phê duyệt xuất cấp vật tư và kiểm tra nhật ký ca.',
      color: 'green',
    },
    [MES_ROLES.QUALITY]: {
      name: 'Chuyên Viên / Quản Lý Chất Lượng (QA/QC)',
      description:
        'Thực hiện kiểm tra chất lượng, xử lý sự không phù hợp (NC), ký duyệt xuất xưởng lô thành phẩm.',
      color: 'purple',
    },
    [MES_ROLES.ADMIN]: {
      name: 'Quản Trị Viên Hệ Thống MES (System Admin)',
      description:
        'Toàn quyền cấu hình hệ thống, phân quyền, quản lý tổ chức nhà máy, công thức, outbox và tích hợp ERP.',
      color: 'red',
    },
  };

  async onModuleInit(): Promise<void> {
    await this.seedDefaultRoles();
  }

  /**
   * Tự động khởi tạo 4 vai trò hệ thống chuẩn nếu chưa tồn tại trong cơ sở dữ liệu
   */
  async seedDefaultRoles(): Promise<void> {
    try {
      for (const roleCode of Object.values(MES_ROLES)) {
        const existing = await this.roleRepo.findOne({
          where: { code: roleCode },
        });

        if (!existing) {
          const meta = this.defaultRoleMetadata[roleCode];
          const initialScopes = [...ROLE_SCOPES[roleCode]];

          await this.roleRepo.save({
            code: roleCode,
            name: meta.name,
            description: meta.description,
            scopes: initialScopes,
            color: meta.color,
            isSystem: true,
            isActive: true,
          });

          this.logger.log(`Auto-seeded system role: ${roleCode}`);
        }
      }
    } catch (error) {
      this.logger.error('Failed to seed default roles:', error);
    }
  }

  /**
   * Lấy danh sách tất cả các vai trò theo điều kiện lọc
   */
  async listRoles(query: QueryRoleDto): Promise<RoleEntity[]> {
    const qb = this.roleRepo.createQueryBuilder('role');

    if (query.isActive !== undefined) {
      qb.andWhere('role.isActive = :isActive', { isActive: query.isActive });
    }

    if (query.search && query.search.trim()) {
      const keyword = `%${query.search.trim()}%`;
      qb.andWhere(
        '(role.code ILIKE :keyword OR role.name ILIKE :keyword OR role.description ILIKE :keyword)',
        { keyword },
      );
    }

    qb.orderBy('role.isSystem', 'DESC');
    qb.addOrderBy('role.createdDate', 'ASC');

    return qb.getMany();
  }

  /**
   * Lấy thông tin chi tiết vai trò theo ID
   */
  async getRoleById(id: string): Promise<RoleEntity> {
    const role = await this.roleRepo.findOne({ where: { id } });
    if (!role) {
      throw new NotFoundException(`Không tìm thấy vai trò với ID: ${id}`);
    }
    return role;
  }

  /**
   * Lấy thông tin chi tiết vai trò theo Code
   */
  async getRoleByCode(code: string): Promise<RoleEntity | null> {
    return this.roleRepo.findOne({ where: { code } });
  }

  /**
   * Tạo một vai trò tùy chỉnh mới
   */
  async createRole(dto: CreateRoleDto): Promise<RoleEntity> {
    const normalizedCode = dto.code.trim().toUpperCase();

    // Kiểm tra trùng mã code
    const existing = await this.roleRepo.findOne({
      where: { code: normalizedCode },
    });
    if (existing) {
      throw new ConflictException(
        `Mã vai trò "${normalizedCode}" đã tồn tại trong hệ thống`,
      );
    }

    // Validate scopes
    const scopes = dto.scopes || [];
    this.validateScopes(scopes);

    const newRole = this.roleRepo.create({
      code: normalizedCode,
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      scopes,
      color: dto.color?.trim() || 'blue',
      isSystem: false,
      isActive: true,
    });

    return this.roleRepo.save(newRole);
  }

  /**
   * Cập nhật thông tin vai trò
   */
  async updateRole(id: string, dto: UpdateRoleDto): Promise<RoleEntity> {
    const role = await this.getRoleById(id);

    if (dto.name !== undefined) {
      role.name = dto.name.trim();
    }

    if (dto.description !== undefined) {
      role.description = dto.description ? dto.description.trim() : null;
    }

    if (dto.color !== undefined) {
      role.color = dto.color.trim();
    }

    if (dto.scopes !== undefined) {
      this.validateScopes(dto.scopes);
      role.scopes = dto.scopes;
    }

    if (dto.isActive !== undefined) {
      if (role.isSystem && !dto.isActive) {
        throw new BadRequestException(
          'Không thể vô hiệu hóa vai trò mặc định của hệ thống',
        );
      }
      role.isActive = dto.isActive;
    }

    return this.roleRepo.save(role);
  }

  /**
   * Xóa vai trò tùy chỉnh (Bảo vệ vai trò hệ thống)
   */
  async deleteRole(id: string): Promise<{ success: boolean; message: string }> {
    const role = await this.getRoleById(id);

    if (role.isSystem) {
      throw new BadRequestException(
        'Không thể xóa vai trò mặc định của hệ thống (isSystem: true)',
      );
    }

    await this.roleRepo.remove(role);
    return {
      success: true,
      message: `Đã xóa thành công vai trò "${role.name}" (${role.code})`,
    };
  }

  /**
   * Lấy ma trận vai trò và phân quyền (Roles & Scopes Matrix) từ Database
   */
  async getRoleMatrix(): Promise<RoleMatrixResponseDto> {
    const rolesFromDb = await this.roleRepo.find({
      order: {
        isSystem: 'DESC',
        createdDate: 'ASC',
      },
    });

    const roles: RoleDefinitionDto[] = rolesFromDb.map((role) => ({
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description || '',
      scopes: role.scopes || [],
      color: role.color || 'blue',
      isSystem: role.isSystem,
      isActive: role.isActive,
    }));

    // Group scopes by domain
    const domainMap = new Map<
      string,
      { label: string; scopes: ScopeDefinitionDto[] }
    >();

    for (const scopeDef of this.scopeDefinitions) {
      if (!domainMap.has(scopeDef.domain)) {
        domainMap.set(scopeDef.domain, {
          label: scopeDef.domainLabel,
          scopes: [],
        });
      }
      domainMap.get(scopeDef.domain)!.scopes.push(scopeDef);
    }

    const domains: RoleDomainGroupDto[] = Array.from(domainMap.entries()).map(
      ([domain, data]) => ({
        domain,
        label: data.label,
        scopes: data.scopes,
      }),
    );

    return {
      roles,
      domains,
      totalScopesCount: this.scopeDefinitions.length,
    };
  }

  /**
   * Lấy danh sách 22 scopes phân loại chuẩn
   */
  getAllScopes(): ScopeDefinitionDto[] {
    return this.scopeDefinitions;
  }

  /**
   * Lấy thông tin Principal người dùng hiện tại
   */
  getCurrentPrincipal(principal: ClientPrincipal): CurrentPrincipalDto {
    return {
      sub: principal.sub,
      email: principal.email,
      role: principal.role,
      scopes: principal.scopes,
    };
  }

  /**
   * Tạo Development Token cho bất kỳ vai trò nào trong DB
   */
  async generateDevToken(
    dto: DevTokenRequestDto,
  ): Promise<DevTokenResponseDto> {
    if (
      process.env.NODE_ENV === 'production' ||
      process.env.ENVIRONMENT === 'production'
    ) {
      throw new ForbiddenException(
        'Dev token generation is strictly disabled in production environment',
      );
    }

    const roleCode = dto.role.trim().toUpperCase();

    // 1. Tìm vai trò trong cơ sở dữ liệu
    const roleRecord = await this.roleRepo.findOne({
      where: { code: roleCode },
    });

    let resolvedRole = roleCode;
    let resolvedScopes: string[] = [];

    if (roleRecord) {
      if (!roleRecord.isActive) {
        throw new BadRequestException(
          `Vai trò "${roleCode}" hiện đang bị tạm khóa (isActive = false)`,
        );
      }
      resolvedRole = roleRecord.code;
      resolvedScopes = roleRecord.scopes || [];
    } else if (isKnownRole(roleCode as MesRole)) {
      // Fallback cho system roles nếu chưa load kịp
      resolvedRole = roleCode;
      resolvedScopes = [...ROLE_SCOPES[roleCode as MesRole]];
    } else {
      throw new BadRequestException(
        `Không tìm thấy vai trò "${dto.role}" trong hệ thống`,
      );
    }

    const sub =
      dto.sub || `user-${resolvedRole.toLowerCase().replace('mes_', '')}-01`;
    const email =
      dto.email ||
      `${resolvedRole.toLowerCase().replace('mes_', '')}@mes.factory`;

    const payload = {
      sub,
      role: resolvedRole,
      email,
      scopes: resolvedScopes,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: '100d',
      user: {
        sub,
        email,
        role: resolvedRole,
        scopes: resolvedScopes,
      },
    };
  }

  private validateScopes(scopes: string[]): void {
    const invalidScopes = scopes.filter((s) => !this.validScopeSet.has(s));
    if (invalidScopes.length > 0) {
      throw new BadRequestException(
        `Các scopes sau không hợp lệ trong hệ thống MES: ${invalidScopes.join(', ')}`,
      );
    }
  }
}
