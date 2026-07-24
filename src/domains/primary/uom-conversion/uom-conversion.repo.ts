import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { UomConversionEntity } from './uom-conversion.entity';

@DefEntityRepository(UomConversionEntity)
export class UomConversionRepo extends PrimaryRepo<UomConversionEntity> {}
