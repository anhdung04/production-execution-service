import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { SiteEntity } from './site.entity';

@DefEntityRepository(SiteEntity)
export class SiteRepo extends PrimaryRepo<SiteEntity> {}
