import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import {
  FactoryEntity,
  FactoryRepo,
  SiteRepo,
} from '~/domains/primary';
import { CreateFactoryDto, ListFactoriesQueryDto } from './dto';
import { isUniqueConstraintViolation } from './organization.helper';

@Injectable()
export class FactoryService {
  constructor(
    @InjectRepo(FactoryRepo) private readonly factoryRepo: FactoryRepo,
    @InjectRepo(SiteRepo) private readonly siteRepo: SiteRepo,
  ) {}

  async create(dto: CreateFactoryDto): Promise<FactoryEntity> {
    const site = await this.siteRepo.findOne({ where: { id: dto.siteId } });
    if (!site?.isActive) {
      throw new BadRequestException('Factory requires an active site');
    }

    const duplicate = await this.factoryRepo.findOne({
      where: { siteId: dto.siteId, code: dto.code },
    });
    if (duplicate) {
      throw new ConflictException(
        `Factory code "${dto.code}" already exists in this site`,
      );
    }

    try {
      return await this.factoryRepo.save(dto);
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictException(
          `Factory code "${dto.code}" already exists in this site`,
        );
      }
      throw error;
    }
  }

  findAll(query: ListFactoriesQueryDto): Promise<FactoryEntity[]> {
    return this.factoryRepo.find({
      where: {
        ...(query.siteId ? { siteId: query.siteId } : {}),
        ...(query.isActive === undefined
          ? {}
          : { isActive: query.isActive }),
      },
      relations: ['site'],
      order: { code: 'ASC' },
    });
  }
}
