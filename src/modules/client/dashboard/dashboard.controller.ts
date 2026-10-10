import { UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import { DashboardService } from './dashboard.service';
import { DashboardSummaryResponseDto } from './dto/dashboard-summary.dto';

@ApiTags('Dashboard')
@DefController('dashboard')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @DefGet('summary', {
    summary: 'Get MES real-time operational dashboard summary',
  })
  @ApiOperation({
    summary: 'Get operational metrics for MES Supervisor/Operator dashboard',
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard operational summary data',
    type: DashboardSummaryResponseDto,
  })
  @RequireScopes(PERMISSION_CODES.PRODUCTION.VIEW)
  async getSummary(): Promise<DashboardSummaryResponseDto> {
    return this.dashboardService.getSummary();
  }
}
