import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index, OneToMany } from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { FactoryEntity } from '../factory/factory.entity';

@Entity('site')
export class SiteEntity extends PrimaryBaseEntity {
  @ApiProperty({ example: 'SITE-HCM' })
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  code: string;

  @ApiProperty({ example: 'Ho Chi Minh Site' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ example: 'Asia/Ho_Chi_Minh' })
  @Column({ type: 'varchar', length: 128 })
  timezone: string;

  @ApiProperty({ default: true })
  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => FactoryEntity, (factory) => factory.site)
  factories?: FactoryEntity[];
}
