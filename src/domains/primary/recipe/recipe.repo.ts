import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { FindOneOptions } from 'typeorm';
import { PrimaryRepo } from '../primary-base.repo';
import { RecipeEntity } from './recipe.entity';

@DefEntityRepository(RecipeEntity)
export class RecipeRepo extends PrimaryRepo<RecipeEntity> {
  findRoutingVersionForUpdate(
    code: string,
    versionNo: number,
  ): Promise<RecipeEntity | null> {
    const qb = this.createQueryBuilder('recipe');
    if ((qb as any).queryRunner?.isTransactionActive) {
      qb.setLock('pessimistic_read', undefined, ['recipe']);
    }
    return qb
      .leftJoinAndSelect('recipe.outputItem', 'outputItem')
      .leftJoinAndSelect('recipe.operations', 'operation')
      .leftJoinAndSelect('operation.workCenter', 'workCenter')
      .leftJoinAndSelect('operation.materials', 'material')
      .leftJoinAndSelect('material.item', 'materialItem')
      .leftJoinAndSelect('operation.resources', 'operationResource')
      .leftJoinAndSelect('operationResource.resource', 'resource')
      .leftJoinAndSelect('recipe.outputs', 'output')
      .leftJoinAndSelect('output.item', 'outputItemSnapshot')
      .leftJoinAndSelect('output.recipeOperation', 'outputOperation')
      .where('recipe.code = :code', { code })
      .andWhere('recipe.versionNo = :versionNo', { versionNo })
      .orderBy('operation.sequenceNo', 'ASC')
      .addOrderBy('material.lineNo', 'ASC')
      .addOrderBy('operationResource.lineNo', 'ASC')
      .addOrderBy('output.lineNo', 'ASC')
      .getOne();
  }

  override findOne(
    options: FindOneOptions<RecipeEntity>,
  ): Promise<RecipeEntity | null> {
    const where = options?.where;
    if (where && !Array.isArray(where) && 'version' in where) {
      const compatibleWhere = { ...where } as Record<string, unknown>;
      compatibleWhere.versionNo = compatibleWhere.version;
      delete compatibleWhere.version;
      return super.findOne({
        ...options,
        where: compatibleWhere,
      } as FindOneOptions<RecipeEntity>);
    }
    return super.findOne(options);
  }
}
