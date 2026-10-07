import { UseGuards, Req, Body, Query, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
  DefPatch,
  DefDelete,
} from 'ape-nestjs-typeorm3-kit';
import { Request } from 'express';
import { RoleService } from './role.service';
import {
  RoleMatrixResponseDto,
  ScopeDefinitionDto,
  CurrentPrincipalDto,
  DevTokenRequestDto,
  DevTokenResponseDto,
  CreateRoleDto,
  UpdateRoleDto,
  QueryRoleDto,
} from './dto';
import { RoleEntity } from '~/domains/primary';
import { ClientAuthGuard } from '~/modules/@share/auth/client-auth.guard';
import { ClientPrincipal } from '~/modules/@share/auth/auth.types';

@ApiTags('Client - Role & Permission Management')
@DefController('roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @DefGet('matrix', {
    summary: 'Lấy ma trận vai trò và phân quyền (Role & Permission Matrix)',
  })
  @ApiResponse({ status: 200, type: RoleMatrixResponseDto })
  async getRoleMatrix(): Promise<RoleMatrixResponseDto> {
    return this.roleService.getRoleMatrix();
  }

  @DefGet('scopes', {
    summary: 'Lấy danh sách tất cả các scopes được hỗ trợ',
  })
  @ApiResponse({ status: 200, type: [ScopeDefinitionDto] })
  getAllScopes(): ScopeDefinitionDto[] {
    return this.roleService.getAllScopes();
  }

  @DefGet('me', {
    summary: 'Lấy thông tin tài khoản và danh sách quyền hiện tại',
  })
  @UseGuards(ClientAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiResponse({ status: 200, type: CurrentPrincipalDto })
  getCurrentUser(@Req() request: Request): CurrentPrincipalDto {
    const principal = request.user as ClientPrincipal;
    return this.roleService.getCurrentPrincipal(principal);
  }

  @DefPost('dev-token', {
    summary: 'Tạo Development Token theo vai trò chỉ định (từ Database)',
  })
  @ApiResponse({ status: 200, type: DevTokenResponseDto })
  async generateDevToken(
    @Body() dto: DevTokenRequestDto,
  ): Promise<DevTokenResponseDto> {
    return this.roleService.generateDevToken(dto);
  }

  @DefGet('', {
    summary: 'Lấy danh sách tất cả các vai trò trong cơ sở dữ liệu',
  })
  @ApiResponse({ status: 200, type: [RoleEntity] })
  async listRoles(@Query() query: QueryRoleDto): Promise<RoleEntity[]> {
    return this.roleService.listRoles(query);
  }

  @DefGet(':id', {
    summary: 'Lấy thông tin chi tiết một vai trò theo ID',
  })
  @ApiResponse({ status: 200, type: RoleEntity })
  async getRoleDetail(@Param('id') id: string): Promise<RoleEntity> {
    return this.roleService.getRoleById(id);
  }

  @DefPost('', {
    summary: 'Tạo vai trò tùy chỉnh mới',
    bodyType: CreateRoleDto,
  })
  @ApiResponse({ status: 201, type: RoleEntity })
  async createRole(@Body() dto: CreateRoleDto): Promise<RoleEntity> {
    return this.roleService.createRole(dto);
  }

  @DefPatch(':id', {
    summary: 'Cập nhật thông tin vai trò và danh sách scopes',
    bodyType: UpdateRoleDto,
  })
  @ApiResponse({ status: 200, type: RoleEntity })
  async updateRole(
    @Param('id') id: string,
    @Body() dto: UpdateRoleDto,
  ): Promise<RoleEntity> {
    return this.roleService.updateRole(id, dto);
  }

  @DefDelete(':id', {
    summary: 'Xóa vai trò tùy chỉnh (Không áp dụng cho vai trò hệ thống)',
  })
  @ApiResponse({ status: 200 })
  async deleteRole(
    @Param('id') id: string,
  ): Promise<{ success: boolean; message: string }> {
    return this.roleService.deleteRole(id);
  }
}
