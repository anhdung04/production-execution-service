import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { ShiftCalendarEntity } from './shift-calendar.entity';

@DefEntityRepository(ShiftCalendarEntity)
export class ShiftCalendarRepo extends PrimaryRepo<ShiftCalendarEntity> {}
