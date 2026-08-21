import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { ResourceEntity } from './resource.entity';

@DefEntityRepository(ResourceEntity)
export class ResourceRepo extends PrimaryRepo<ResourceEntity> {}
