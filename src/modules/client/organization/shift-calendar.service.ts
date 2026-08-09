import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import {
  ShiftCalendarEntity,
  ShiftCalendarRepo,
  ShiftRepo,
} from '~/domains/primary';
import {
  Between,
  FindOptionsWhere,
  LessThanOrEqual,
  MoreThanOrEqual,
} from 'typeorm';
import {
  ListShiftCalendarsQueryDto,
  ShiftCalendarParamDto,
  UpsertShiftCalendarDto,
} from './dto';
import {
  getShiftDurationMinutes,
  isUniqueConstraintViolation,
  isValidWorkingDate,
} from './organization.helper';

@Injectable()
export class ShiftCalendarService {
  constructor(
    @InjectRepo(ShiftCalendarRepo)
    private readonly shiftCalendarRepo: ShiftCalendarRepo,
    @InjectRepo(ShiftRepo) private readonly shiftRepo: ShiftRepo,
  ) {}

  async upsert(
    params: ShiftCalendarParamDto,
    dto: UpsertShiftCalendarDto,
  ): Promise<ShiftCalendarEntity> {
    this.assertWorkingDate(params.workingDate);

    const shift = await this.shiftRepo.findOne({
      where: { id: params.shiftId },
      relations: [
        'workCenter',
        'workCenter.productionLine',
        'workCenter.productionLine.factory',
        'workCenter.productionLine.factory.site',
      ],
    });
    if (
      !shift?.isActive ||
      !shift.workCenter?.isActive ||
      !shift.workCenter.productionLine?.isActive ||
      !shift.workCenter.productionLine.factory?.isActive ||
      !shift.workCenter.productionLine.factory.site?.isActive
    ) {
      throw new BadRequestException(
        'Shift calendar requires an active shift and organization hierarchy',
      );
    }

    const shiftDuration = getShiftDurationMinutes(
      shift.startTime,
      shift.endTime,
    );
    if (dto.capacityMinutes > shiftDuration) {
      throw new BadRequestException(
        `Capacity cannot exceed the shift duration of ${shiftDuration} minutes`,
      );
    }

    const existing = await this.shiftCalendarRepo.findOne({
      where: {
        shiftId: params.shiftId,
        workingDate: params.workingDate,
      },
    });
    const value = {
      ...(existing?.id ? { id: existing.id } : {}),
      shiftId: params.shiftId,
      workingDate: params.workingDate,
      capacityMinutes: dto.capacityMinutes,
      note: dto.note ?? null,
    };

    try {
      return await this.shiftCalendarRepo.save(value);
    } catch (error) {
      if (!isUniqueConstraintViolation(error)) {
        throw error;
      }

      const concurrent = await this.shiftCalendarRepo.findOne({
        where: {
          shiftId: params.shiftId,
          workingDate: params.workingDate,
        },
      });
      return this.shiftCalendarRepo.save({ ...value, id: concurrent.id });
    }
  }

  findAll(
    query: ListShiftCalendarsQueryDto,
  ): Promise<ShiftCalendarEntity[]> {
    if (query.fromDate) this.assertWorkingDate(query.fromDate);
    if (query.toDate) this.assertWorkingDate(query.toDate);
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      throw new BadRequestException('fromDate cannot be after toDate');
    }

    const where: FindOptionsWhere<ShiftCalendarEntity> = {
      ...(query.shiftId ? { shiftId: query.shiftId } : {}),
    };
    if (query.fromDate && query.toDate) {
      where.workingDate = Between(query.fromDate, query.toDate);
    } else if (query.fromDate) {
      where.workingDate = MoreThanOrEqual(query.fromDate);
    } else if (query.toDate) {
      where.workingDate = LessThanOrEqual(query.toDate);
    }

    return this.shiftCalendarRepo.find({
      where,
      relations: ['shift'],
      order: { workingDate: 'ASC' },
    });
  }

  private assertWorkingDate(value: string): void {
    if (!isValidWorkingDate(value)) {
      throw new BadRequestException('workingDate must be a valid YYYY-MM-DD');
    }
  }
}
