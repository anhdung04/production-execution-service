import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { UserEntity } from './user.entity';

@DefEntityRepository(UserEntity)
export class UserRepo extends PrimaryRepo<UserEntity> {}
