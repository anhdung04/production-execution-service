import { Injectable } from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { AuditEventEntity, AuditEventRepo } from '~/domains/primary';
import { ListAuditEventsQueryDto } from './dto/audit.dto';

@Injectable()
export class AuditQueryService {
  constructor(
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
  ) {}

  async list(
    query: ListAuditEventsQueryDto,
  ): Promise<{ items: AuditEventEntity[]; total: number }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;

    const qb = this.auditEventRepo.createQueryBuilder('audit');

    if (query.action) {
      qb.andWhere('audit.action = :action', { action: query.action });
    }
    if (query.subjectType) {
      qb.andWhere('audit.subjectType = :subjectType', {
        subjectType: query.subjectType,
      });
    }
    if (query.subjectId) {
      qb.andWhere('audit.subjectId = :subjectId', {
        subjectId: query.subjectId,
      });
    }
    if (query.actorId) {
      qb.andWhere('audit.actorId = :actorId', { actorId: query.actorId });
    }
    if (query.from) {
      qb.andWhere('audit.createdDate >= :from', { from: new Date(query.from) });
    }
    if (query.to) {
      qb.andWhere('audit.createdDate <= :to', { to: new Date(query.to) });
    }

    qb.orderBy('audit.createdDate', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }
}
