import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { nanoid } from 'nanoid';
import { BusinessException } from '~/@systems/exceptions';
import { NSApproval, NSAudit } from '~/common/enums';
import {
  ApprovalRequestEntity,
  ApprovalRequestRepo,
  AuditEventRepo,
} from '~/domains/primary';
import { getClientPrincipal } from '~/modules/@share/auth/auth-context';
import {
  assertCanCancelApproval,
  assertCanDecideApproval,
  assertPrincipalCanDecide,
} from './domain/approval-lifecycle';
import { DecideApprovalDto } from './dto/approval.dto';

export interface CreateApprovalParams {
  approvalType: NSApproval.EType;
  subjectType: string;
  subjectId: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

@Injectable()
export class ApprovalRequestService {
  constructor(
    @InjectRepo(ApprovalRequestRepo)
    private readonly approvalRequestRepo: ApprovalRequestRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
  ) {}

  async getById(id: string): Promise<ApprovalRequestEntity> {
    const approval = await this.approvalRequestRepo.findOne({ where: { id } });
    if (!approval) {
      throw new BusinessException(`Approval request "${id}" not found`);
    }
    return approval;
  }

  async list(params: {
    status?: NSApproval.EStatus;
    approvalType?: NSApproval.EType;
    subjectType?: string;
    subjectId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: ApprovalRequestEntity[]; total: number }> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;

    const qb = this.approvalRequestRepo.createQueryBuilder('approval');
    if (params.status) {
      qb.andWhere('approval.status = :status', { status: params.status });
    }
    if (params.approvalType) {
      qb.andWhere('approval.approvalType = :approvalType', {
        approvalType: params.approvalType,
      });
    }
    if (params.subjectType) {
      qb.andWhere('approval.subjectType = :subjectType', {
        subjectType: params.subjectType,
      });
    }
    if (params.subjectId) {
      qb.andWhere('approval.subjectId = :subjectId', {
        subjectId: params.subjectId,
      });
    }

    qb.orderBy('approval.createdDate', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  @DefTransaction()
  async create(params: CreateApprovalParams): Promise<ApprovalRequestEntity> {
    const existing = await this.approvalRequestRepo.findPendingBySubject({
      approvalType: params.approvalType,
      subjectType: params.subjectType,
      subjectId: params.subjectId,
    });
    if (existing) {
      return existing;
    }

    const requestedBy =
      params.requestedBy ?? getClientPrincipal()?.sub ?? 'SYSTEM';

    const approval = await this.approvalRequestRepo.save({
      requestNo: this.generateRequestNo(),
      approvalType: params.approvalType,
      subjectType: params.subjectType,
      subjectId: params.subjectId,
      status: NSApproval.EStatus.PENDING,
      requestedBy,
      requestedAt: new Date(),
      payload: params.payload ?? {},
    });

    await this.auditEventRepo.record({
      action: NSAudit.EAction.APPROVAL_REQUESTED,
      subjectType: 'APPROVAL_REQUEST',
      subjectId: approval.id!,
      metadata: {
        approvalType: approval.approvalType,
        targetSubjectType: approval.subjectType,
        targetSubjectId: approval.subjectId,
        requestNo: approval.requestNo,
      },
    });

    return approval;
  }

  @DefTransaction()
  async approve(
    id: string,
    dto: DecideApprovalDto = {},
  ): Promise<ApprovalRequestEntity> {
    const approval = await this.approvalRequestRepo.findForUpdateById(id);
    if (!approval) {
      throw new BusinessException(`Approval request "${id}" not found`);
    }
    assertCanDecideApproval(approval.status);
    assertPrincipalCanDecide(
      getClientPrincipal()?.scopes ?? [],
      approval.approvalType,
    );

    approval.status = NSApproval.EStatus.APPROVED;
    approval.decidedBy = getClientPrincipal()?.sub ?? 'SYSTEM';
    approval.decidedAt = new Date();
    approval.decisionNote = dto.note?.trim() || null;
    const saved = await this.approvalRequestRepo.save(approval);

    await this.auditEventRepo.record({
      action: NSAudit.EAction.APPROVAL_GRANTED,
      subjectType: 'APPROVAL_REQUEST',
      subjectId: saved.id!,
      metadata: {
        approvalType: saved.approvalType,
        targetSubjectType: saved.subjectType,
        targetSubjectId: saved.subjectId,
        note: saved.decisionNote,
      },
    });

    return saved;
  }

  @DefTransaction()
  async reject(
    id: string,
    dto: DecideApprovalDto = {},
  ): Promise<ApprovalRequestEntity> {
    const approval = await this.approvalRequestRepo.findForUpdateById(id);
    if (!approval) {
      throw new BusinessException(`Approval request "${id}" not found`);
    }
    assertCanDecideApproval(approval.status);
    assertPrincipalCanDecide(
      getClientPrincipal()?.scopes ?? [],
      approval.approvalType,
    );

    approval.status = NSApproval.EStatus.REJECTED;
    approval.decidedBy = getClientPrincipal()?.sub ?? 'SYSTEM';
    approval.decidedAt = new Date();
    approval.decisionNote = dto.note?.trim() || null;
    const saved = await this.approvalRequestRepo.save(approval);

    await this.auditEventRepo.record({
      action: NSAudit.EAction.APPROVAL_REJECTED,
      subjectType: 'APPROVAL_REQUEST',
      subjectId: saved.id!,
      metadata: {
        approvalType: saved.approvalType,
        targetSubjectType: saved.subjectType,
        targetSubjectId: saved.subjectId,
        note: saved.decisionNote,
      },
    });

    return saved;
  }

  @DefTransaction()
  async cancel(id: string): Promise<ApprovalRequestEntity> {
    const approval = await this.approvalRequestRepo.findForUpdateById(id);
    if (!approval) {
      throw new BusinessException(`Approval request "${id}" not found`);
    }
    assertCanCancelApproval(approval.status);

    approval.status = NSApproval.EStatus.CANCELLED;
    approval.decidedBy = getClientPrincipal()?.sub ?? 'SYSTEM';
    approval.decidedAt = new Date();
    const saved = await this.approvalRequestRepo.save(approval);

    await this.auditEventRepo.record({
      action: NSAudit.EAction.APPROVAL_CANCELLED,
      subjectType: 'APPROVAL_REQUEST',
      subjectId: saved.id!,
      metadata: {
        approvalType: saved.approvalType,
        targetSubjectType: saved.subjectType,
        targetSubjectId: saved.subjectId,
      },
    });

    return saved;
  }

  findPendingBySubject(params: {
    approvalType: NSApproval.EType;
    subjectType: string;
    subjectId: string;
  }): Promise<ApprovalRequestEntity | null> {
    return this.approvalRequestRepo.findPendingBySubject(params);
  }

  findApprovedBySubject(params: {
    approvalType: NSApproval.EType;
    subjectType: string;
    subjectId: string;
  }): Promise<ApprovalRequestEntity | null> {
    return this.approvalRequestRepo.findApprovedBySubject(params);
  }

  private generateRequestNo(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `APR-${date}-${nanoid(8).toUpperCase()}`;
  }
}
