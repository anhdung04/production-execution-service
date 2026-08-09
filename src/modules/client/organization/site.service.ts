import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepo } from 'ape-nestjs-typeorm3-kit';
import { SiteEntity, SiteRepo } from '~/domains/primary';
import { CreateSiteDto, ListSitesQueryDto } from './dto';
import {
  isUniqueConstraintViolation,
  isValidIanaTimeZone,
} from './organization.helper';

@Injectable()
export class SiteService {
  constructor(@InjectRepo(SiteRepo) private readonly siteRepo: SiteRepo) {}

  async create(dto: CreateSiteDto): Promise<SiteEntity> {
    if (!isValidIanaTimeZone(dto.timezone)) {
      throw new BadRequestException(
        `Timezone "${dto.timezone}" is not a valid IANA timezone`,
      );
    }

    const duplicate = await this.siteRepo.findOne({
      where: { code: dto.code },
    });
    if (duplicate) {
      throw new ConflictException(`Site code "${dto.code}" already exists`);
    }

    try {
      return await this.siteRepo.save(dto);
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictException(`Site code "${dto.code}" already exists`);
      }
      throw error;
    }
  }

  findAll(query: ListSitesQueryDto): Promise<SiteEntity[]> {
    return this.siteRepo.find({
      where:
        query.isActive === undefined ? {} : { isActive: query.isActive },
      order: { code: 'ASC' },
    });
  }
}
