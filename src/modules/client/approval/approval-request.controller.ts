import { Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  DefController,
  DefGet,
  DefPost,
} from 'ape-nestjs-typeorm3-kit';
import { ApprovalRequestEntity } from '~/domains/primary';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import { ApprovalRequestService } from './approval-request.service';
import { DecideApprovalDto, ListApprovalsQueryDto } from './dto/approval.dto';

@DefController('approvals')
@UseGuards(ClientAuthGuard, ScopesGuard)
@ApiBearerAuth('bearer')
export class ApprovalRequestController {
  constructor(
    private readonly approvalRequestService: ApprovalRequestService,
  ) {}

  @DefGet('', { summary: 'List approval requests' })
  @RequireScopes(PERMISSION_CODES.APPROVAL.VIEW)
  async list(@Query() query: ListApprovalsQueryDto) {
    return this.approvalRequestService.list(query);
  }

  @DefGet(':id', { summary: 'Get approval request detail' })
  @RequireScopes(PERMISSION_CODES.APPROVAL.VIEW)
  getById(@Param('id') id: string): Promise<ApprovalRequestEntity> {
    return this.approvalRequestService.getById(id);
  }

  @DefPost(':id/approve', {
    summary: 'Approve pending request',
    bodyType: DecideApprovalDto,
  })
  @RequireScopes(PERMISSION_CODES.APPROVAL.DECIDE)
  approve(
    @Param('id') id: string,
    @Body() dto: DecideApprovalDto,
  ): Promise<ApprovalRequestEntity> {
    return this.approvalRequestService.approve(id, dto ?? {});
  }

  @DefPost(':id/reject', {
    summary: 'Reject pending request',
    bodyType: DecideApprovalDto,
  })
  @RequireScopes(PERMISSION_CODES.APPROVAL.DECIDE)
  reject(
    @Param('id') id: string,
    @Body() dto: DecideApprovalDto,
  ): Promise<ApprovalRequestEntity> {
    return this.approvalRequestService.reject(id, dto ?? {});
  }

  @DefPost(':id/cancel', { summary: 'Cancel pending request' })
  @RequireScopes(PERMISSION_CODES.APPROVAL.DECIDE)
  cancel(@Param('id') id: string): Promise<ApprovalRequestEntity> {
    return this.approvalRequestService.cancel(id);
  }
}
