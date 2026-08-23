import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { QualityInspectionResultEntity } from './quality-inspection-result.entity';

@DefEntityRepository(QualityInspectionResultEntity)
export class QualityInspectionResultRepo extends PrimaryRepo<QualityInspectionResultEntity> {}
