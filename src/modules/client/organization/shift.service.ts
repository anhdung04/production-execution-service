import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import {
  ShiftEntity,
  ShiftRepo,
  WorkCenterRepo,
} from '~/domains/primary';
import { CreateShiftDto, ListShiftsQueryDto } from './dto';
import {
  doesShiftCrossMidnight,
  isUniqueConstraintViolation,
} from './organization.helper';

@Injectable()
export class ShiftService {
  constructor(
    @InjectRepo(ShiftRepo) private readonly shiftRepo: ShiftRepo,
    @InjectRepo(WorkCenterRepo)
    private readonly workCenterRepo: WorkCenterRepo,
  ) {}

  async create(dto: CreateShiftDto): Promise<ShiftEntity> {
    const workCenter = await this.workCenterRepo.findOne({
      where: { id: dto.workCenterId },
      relations: [
        'productionLine',
        'productionLine.factory',
        'productionLine.factory.site',
      ],
    });
    if (
      !workCenter?.isActive ||
      !workCenter.productionLine?.isActive ||
      !workCenter.productionLine.factory?.isActive ||
      !workCenter.productionLine.factory.site?.isActive
    ) {
      throw new BadRequestException(
        'Shift requires an active work center and organization hierarchy',
      );
    }

    const duplicate = await this.shiftRepo.findOne({
      where: { workCenterId: dto.workCenterId, code: dto.code },
    });
    if (duplicate) {
      throw new ConflictException(
        `Shift code "${dto.code}" already exists in this work center`,
      );
    }

    const shift = {
      ...dto,
      crossesMidnight: doesShiftCrossMidnight(dto.startTime, dto.endTime),
    };
    try {
      return await this.shiftRepo.save(shift);
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictException(
          `Shift code "${dto.code}" already exists in this work center`,
        );
      }
      throw error;
    }
  }

  findAll(query: ListShiftsQueryDto): Promise<ShiftEntity[]> {
    return this.shiftRepo.find({
      where: {
        ...(query.workCenterId ? { workCenterId: query.workCenterId } : {}),
        ...(query.isActive === undefined
          ? {}
          : { isActive: query.isActive }),
      },
      relations: [
        'workCenter',
        'workCenter.productionLine',
        'workCenter.productionLine.factory',
        'workCenter.productionLine.factory.site',
      ],
      order: { code: 'ASC' },
    });
  }
}
