import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { ResourceEntity, ResourceRepo, WorkCenterRepo } from '~/domains/primary';
import { CreateResourceDto, ListResourcesQueryDto } from './recipe.dto';

@Injectable()
export class ResourceService {
  constructor(
    @InjectRepo(ResourceRepo) private readonly resourceRepo: ResourceRepo,
    @InjectRepo(WorkCenterRepo)
    private readonly workCenterRepo: WorkCenterRepo,
  ) {}

  async create(dto: CreateResourceDto): Promise<ResourceEntity> {
    const code = dto.code.trim().toUpperCase();
    if (dto.workCenterId) {
      const workCenter = await this.workCenterRepo.findOne({
        where: { id: dto.workCenterId, isActive: true },
      });
      if (!workCenter) {
        throw new BadRequestException('Resource work center must be active');
      }
    }
    if (await this.resourceRepo.findOne({ where: { code } })) {
      throw new ConflictException(`Resource code "${code}" already exists`);
    }
    try {
      return await this.resourceRepo.save({
        ...dto,
        code,
        name: dto.name.trim(),
        uom: dto.uom.trim().toUpperCase(),
        isActive: dto.isActive ?? true,
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new ConflictException(`Resource code "${code}" already exists`);
      }
      throw error;
    }
  }

  findAll(query: ListResourcesQueryDto): Promise<ResourceEntity[]> {
    return this.resourceRepo.find({
      where: {
        ...(query.type ? { type: query.type } : {}),
        ...(query.workCenterId ? { workCenterId: query.workCenterId } : {}),
        ...(query.isActive === undefined
          ? {}
          : { isActive: query.isActive }),
      },
      relations: ['workCenter'],
      order: { code: 'ASC' },
    });
  }
}
