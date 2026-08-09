import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import {
  ProductionLineRepo,
  WorkCenterEntity,
  WorkCenterRepo,
} from '~/domains/primary';
import { CreateWorkCenterDto, ListWorkCentersQueryDto } from './dto';
import { isUniqueConstraintViolation } from './organization.helper';

@Injectable()
export class WorkCenterService {
  constructor(
    @InjectRepo(WorkCenterRepo)
    private readonly workCenterRepo: WorkCenterRepo,
    @InjectRepo(ProductionLineRepo)
    private readonly productionLineRepo: ProductionLineRepo,
  ) {}

  async create(dto: CreateWorkCenterDto): Promise<WorkCenterEntity> {
    const line = await this.productionLineRepo.findOne({
      where: { id: dto.productionLineId },
      relations: ['factory', 'factory.site'],
    });
    if (
      !line?.isActive ||
      !line.factory?.isActive ||
      !line.factory.site?.isActive
    ) {
      throw new BadRequestException(
        'Work center requires an active production line, factory, and site',
      );
    }

    const duplicate = await this.workCenterRepo.findOne({
      where: { productionLineId: dto.productionLineId, code: dto.code },
    });
    if (duplicate) {
      throw new ConflictException(
        `Work center code "${dto.code}" already exists in this production line`,
      );
    }

    try {
      return await this.workCenterRepo.save(dto);
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictException(
          `Work center code "${dto.code}" already exists in this production line`,
        );
      }
      throw error;
    }
  }

  findAll(query: ListWorkCentersQueryDto): Promise<WorkCenterEntity[]> {
    return this.workCenterRepo.find({
      where: {
        ...(query.productionLineId
          ? { productionLineId: query.productionLineId }
          : {}),
        ...(query.isActive === undefined
          ? {}
          : { isActive: query.isActive }),
      },
      relations: [
        'productionLine',
        'productionLine.factory',
        'productionLine.factory.site',
      ],
      order: { code: 'ASC' },
    });
  }
}
