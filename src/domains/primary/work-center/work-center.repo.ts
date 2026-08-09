import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { WorkCenterEntity } from './work-center.entity';

@DefEntityRepository(WorkCenterEntity)
export class WorkCenterRepo extends PrimaryRepo<WorkCenterEntity> {}
