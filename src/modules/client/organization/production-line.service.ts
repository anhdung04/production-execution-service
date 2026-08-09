import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import {
  FactoryRepo,
  ProductionLineEntity,
  ProductionLineRepo,
} from '~/domains/primary';
import {
  CreateProductionLineDto,
  ListProductionLinesQueryDto,
} from './dto';
import { isUniqueConstraintViolation } from './organization.helper';

@Injectable()
export class ProductionLineService {
  constructor(
    @InjectRepo(ProductionLineRepo)
    private readonly productionLineRepo: ProductionLineRepo,
    @InjectRepo(FactoryRepo) private readonly factoryRepo: FactoryRepo,
  ) {}

  async create(dto: CreateProductionLineDto): Promise<ProductionLineEntity> {
    const factory = await this.factoryRepo.findOne({
      where: { id: dto.factoryId },
      relations: ['site'],
    });
    if (!factory?.isActive || !factory.site?.isActive) {
      throw new BadRequestException(
        'Production line requires an active factory and site',
      );
    }

    const duplicate = await this.productionLineRepo.findOne({
      where: { factoryId: dto.factoryId, code: dto.code },
    });
    if (duplicate) {
      throw new ConflictException(
        `Production line code "${dto.code}" already exists in this factory`,
      );
    }

    try {
      return await this.productionLineRepo.save(dto);
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictException(
          `Production line code "${dto.code}" already exists in this factory`,
        );
      }
      throw error;
    }
  }

  findAll(
    query: ListProductionLinesQueryDto,
  ): Promise<ProductionLineEntity[]> {
    return this.productionLineRepo.find({
      where: {
        ...(query.factoryId ? { factoryId: query.factoryId } : {}),
        ...(query.isActive === undefined
          ? {}
          : { isActive: query.isActive }),
      },
      relations: ['factory', 'factory.site'],
      order: { code: 'ASC' },
    });
  }
}
