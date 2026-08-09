import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';
import { ProductionLineEntity } from '../production-line/production-line.entity';
import { SiteEntity } from '../site/site.entity';

@Entity('factory')
@Index(['siteId', 'code'], { unique: true })
export class FactoryEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Index()
  @Column({ type: 'uuid' })
  siteId: string;

  @ManyToOne(() => SiteEntity, (site) => site.factories, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'siteId' })
  site?: SiteEntity;

  @ApiProperty({ example: 'FACTORY-01' })
  @Column({ type: 'varchar', length: 64 })
  code: string;

  @ApiProperty({ example: 'Main Factory' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ default: true })
  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => ProductionLineEntity, (line) => line.factory)
  productionLines?: ProductionLineEntity[];
}
