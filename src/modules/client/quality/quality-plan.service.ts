import { Injectable } from '@nestjs/common';
import { DefTransaction, InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { nanoid } from 'nanoid';
import { BusinessException } from '~/@systems/exceptions';
import { NSAudit, NSQuality } from '~/common/enums';
import {
  AuditEventRepo,
  ItemRepo,
  QualityPlanCharacteristicRepo,
  QualityPlanEntity,
  QualityPlanRepo,
} from '~/domains/primary';
import {
  AddQualityPlanCharacteristicsDto,
  CreateQualityPlanDto,
} from './dto/quality.dto';

@Injectable()
export class QualityPlanService {
  constructor(
    @InjectRepo(QualityPlanRepo)
    private readonly qualityPlanRepo: QualityPlanRepo,
    @InjectRepo(QualityPlanCharacteristicRepo)
    private readonly qualityPlanCharacteristicRepo: QualityPlanCharacteristicRepo,
    @InjectRepo(ItemRepo)
    private readonly itemRepo: ItemRepo,
    @InjectRepo(AuditEventRepo)
    private readonly auditEventRepo: AuditEventRepo,
  ) {}

  async getById(id: string): Promise<QualityPlanEntity> {
    const plan = await this.qualityPlanRepo.findOne({
      where: { id },
      relations: ['characteristics'],
    });
    if (!plan) {
      throw new BusinessException(`Quality plan "${id}" not found`);
    }
    return plan;
  }

  @DefTransaction()
  async create(dto: CreateQualityPlanDto): Promise<QualityPlanEntity> {
    const item = await this.itemRepo.findOne({ where: { id: dto.itemId } });
    if (!item) {
      throw new BusinessException(`Item "${dto.itemId}" not found`);
    }

    const plan = await this.qualityPlanRepo.save({
      itemId: dto.itemId,
      planCode: dto.planCode.trim().toUpperCase(),
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      versionNo: 1,
      status: NSQuality.EPlanStatus.DRAFT,
    });

    if (dto.characteristics?.length) {
      await this.qualityPlanCharacteristicRepo.saves(
        dto.characteristics.map((characteristic, index) => ({
          qualityPlanId: plan.id!,
          characteristicCode: characteristic.characteristicCode
            .trim()
            .toUpperCase(),
          name: characteristic.name.trim(),
          specMin: characteristic.specMin ?? null,
          specMax: characteristic.specMax ?? null,
          uom: characteristic.uom?.trim() || null,
          isRequired: characteristic.isRequired !== false,
          sortOrder: characteristic.sortOrder ?? index + 1,
        })),
      );
    }

    await this.auditEventRepo.record({
      action: NSAudit.EAction.QUALITY_PLAN_CREATED,
      subjectType: 'QUALITY_PLAN',
      subjectId: plan.id!,
      metadata: {
        itemId: plan.itemId,
        planCode: plan.planCode,
        versionNo: plan.versionNo,
      },
    });

    return this.getById(plan.id!);
  }

  @DefTransaction()
  async addCharacteristics(
    id: string,
    dto: AddQualityPlanCharacteristicsDto,
  ): Promise<QualityPlanEntity> {
    const plan = await this.qualityPlanRepo.findForUpdateById(id);
    if (!plan) {
      throw new BusinessException(`Quality plan "${id}" not found`);
    }
    if (plan.status !== NSQuality.EPlanStatus.DRAFT) {
      throw new BusinessException(
        'Characteristics can only be added to DRAFT quality plans',
      );
    }

    await this.qualityPlanCharacteristicRepo.saves(
      dto.characteristics.map((characteristic, index) => ({
        qualityPlanId: plan.id!,
        characteristicCode: characteristic.characteristicCode
          .trim()
          .toUpperCase(),
        name: characteristic.name.trim(),
        specMin: characteristic.specMin ?? null,
        specMax: characteristic.specMax ?? null,
        uom: characteristic.uom?.trim() || null,
        isRequired: characteristic.isRequired !== false,
        sortOrder: characteristic.sortOrder ?? index + 1,
      })),
    );

    return this.getById(plan.id!);
  }

  @DefTransaction()
  async activate(id: string): Promise<QualityPlanEntity> {
    const plan = await this.qualityPlanRepo.findForUpdateById(id);
    if (!plan) {
      throw new BusinessException(`Quality plan "${id}" not found`);
    }
    if (plan.status !== NSQuality.EPlanStatus.DRAFT) {
      throw new BusinessException(
        `Quality plan can only be activated from DRAFT (got "${plan.status}")`,
      );
    }

    const characteristics = await this.qualityPlanCharacteristicRepo.findByPlanId(
      plan.id!,
    );
    if (characteristics.length === 0) {
      throw new BusinessException(
        'Quality plan requires at least one characteristic before activation',
      );
    }

    const activePlans = await this.qualityPlanRepo.find({
      where: {
        itemId: plan.itemId,
        status: NSQuality.EPlanStatus.ACTIVE,
      },
    });
    for (const activePlan of activePlans) {
      activePlan.status = NSQuality.EPlanStatus.INACTIVE;
      await this.qualityPlanRepo.save(activePlan);
    }

    plan.status = NSQuality.EPlanStatus.ACTIVE;
    await this.qualityPlanRepo.save(plan);

    await this.auditEventRepo.record({
      action: NSAudit.EAction.QUALITY_PLAN_ACTIVATED,
      subjectType: 'QUALITY_PLAN',
      subjectId: plan.id!,
      metadata: {
        itemId: plan.itemId,
        planCode: plan.planCode,
        versionNo: plan.versionNo,
      },
    });

    return this.getById(plan.id!);
  }

  findActiveByItemId(itemId: string): Promise<QualityPlanEntity | null> {
    return this.qualityPlanRepo.findActiveByItemId(itemId);
  }
}
