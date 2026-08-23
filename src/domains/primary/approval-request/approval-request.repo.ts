import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { NSApproval } from '~/common/enums';
import { PrimaryRepo } from '../primary-base.repo';
import { ApprovalRequestEntity } from './approval-request.entity';

@DefEntityRepository(ApprovalRequestEntity)
export class ApprovalRequestRepo extends PrimaryRepo<ApprovalRequestEntity> {
  findForUpdateById(id: string): Promise<ApprovalRequestEntity | null> {
    return this.createQueryBuilder('approval')
      .setLock('pessimistic_write')
      .where('approval.id = :id', { id })
      .getOne();
  }

  findPendingBySubject(params: {
    approvalType: NSApproval.EType;
    subjectType: string;
    subjectId: string;
  }): Promise<ApprovalRequestEntity | null> {
    return this.findOne({
      where: {
        approvalType: params.approvalType,
        subjectType: params.subjectType,
        subjectId: params.subjectId,
        status: NSApproval.EStatus.PENDING,
      },
      order: { createdDate: 'DESC' },
    });
  }

  findApprovedBySubject(params: {
    approvalType: NSApproval.EType;
    subjectType: string;
    subjectId: string;
  }): Promise<ApprovalRequestEntity | null> {
    return this.findOne({
      where: {
        approvalType: params.approvalType,
        subjectType: params.subjectType,
        subjectId: params.subjectId,
        status: NSApproval.EStatus.APPROVED,
      },
      order: { decidedAt: 'DESC' },
    });
  }
}
