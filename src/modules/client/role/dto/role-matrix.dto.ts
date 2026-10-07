import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RoleDefinitionDto {
  @ApiPropertyOptional({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id?: string;

  @ApiProperty({ example: 'MES_ADMIN' })
  code: string;

  @ApiProperty({ example: 'Quản Trị Viên MES (System Admin)' })
  name: string;

  @ApiProperty({ example: 'Toàn quyền quản trị hệ thống, vận hành sản xuất, phê duyệt và cấu hình master data.' })
  description: string;

  @ApiProperty({ example: ['production:read', 'production:manage', 'organization:manage'], isArray: true })
  scopes: string[];

  @ApiProperty({ example: 'red' })
  color: string;

  @ApiProperty({ example: true })
  isSystem: boolean;

  @ApiPropertyOptional({ example: true })
  isActive?: boolean;
}

export class ScopeDefinitionDto {
  @ApiProperty({ example: 'production:manage' })
  scope: string;

  @ApiProperty({ example: 'production' })
  domain: string;

  @ApiProperty({ example: 'Điều hành sản xuất' })
  domainLabel: string;

  @ApiProperty({ example: 'Tạo lệnh, gán chuyền, kích hoạt mẻ sản xuất' })
  name: string;

  @ApiProperty({ example: 'Cho phép tạo và điều hành lệnh sản xuất, phân bổ batch' })
  description: string;

  @ApiProperty({ example: 'manage' })
  action: 'read' | 'manage' | 'approve' | 'decide';
}

export class RoleDomainGroupDto {
  @ApiProperty({ example: 'production' })
  domain: string;

  @ApiProperty({ example: 'Sản xuất & Vận hành (Production)' })
  label: string;

  @ApiProperty({ type: [ScopeDefinitionDto] })
  scopes: ScopeDefinitionDto[];
}

export class RoleMatrixResponseDto {
  @ApiProperty({ type: [RoleDefinitionDto] })
  roles: RoleDefinitionDto[];

  @ApiProperty({ type: [RoleDomainGroupDto] })
  domains: RoleDomainGroupDto[];

  @ApiProperty({ example: 22 })
  totalScopesCount: number;
}

export class CurrentPrincipalDto {
  @ApiProperty({ example: 'admin-1' })
  sub: string;

  @ApiPropertyOptional({ example: 'admin@mes.local' })
  email?: string;

  @ApiPropertyOptional({ example: 'MES_ADMIN' })
  role?: string;

  @ApiProperty({ isArray: true, example: ['production:read', 'production:manage'] })
  scopes: string[];
}

export class DevTokenRequestDto {
  @ApiProperty({ example: 'MES_ADMIN', enum: ['MES_OPERATOR', 'MES_SUPERVISOR', 'MES_QUALITY', 'MES_ADMIN'] })
  role: string;

  @ApiPropertyOptional({ example: 'dev-user-01' })
  sub?: string;

  @ApiPropertyOptional({ example: 'dev@mes.local' })
  email?: string;
}

export class DevTokenResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  tokenType: string;

  @ApiProperty()
  expiresIn: string;

  @ApiProperty({ type: CurrentPrincipalDto })
  user: CurrentPrincipalDto;
}
