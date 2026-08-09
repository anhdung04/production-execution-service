import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { ShiftEntity } from './shift.entity';

@DefEntityRepository(ShiftEntity)
export class ShiftRepo extends PrimaryRepo<ShiftEntity> {}
