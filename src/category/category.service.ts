import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { ILike, Repository } from 'typeorm';

import { KeysetPage, KeysetQuery, listAll } from '../common/pagination/keyset';
import { PageQuery, toPageMeta } from '../common/pagination/page-query';
import { findOrThrow, removeKeepingId } from '../common/persistence/find-or-throw';
import { toDto, toDtos } from '../common/serialization/to-dto';
import { CategoryNotFoundError } from './domain/category-errors';
import { normalizeCategoryName } from './domain/category-name';
import { CategoryDto } from './dto/category.dto';
import { CategoryPage, CategoryResponse } from './dto/category.response';
import { Category } from './entities/category.entity';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  async create({ categoryName }: CategoryDto): Promise<CategoryResponse> {
    const saved = await this.categories.save({
      categoryName: normalizeCategoryName(categoryName),
    });
    return toDto(CategoryResponse, saved);
  }

  async findAll({ query, page, limit }: PageQuery): Promise<CategoryPage> {
    const result = await paginate<Category>(
      this.categories,
      { page, limit },
      query
        ? {
            where: { categoryName: ILike(`%${query}%`) },
            order: { categoryName: 'ASC' },
          }
        : { order: { id: 'ASC' } },
    );
    return { items: toDtos(CategoryResponse, result.items), meta: toPageMeta(result.meta) };
  }

  listAll(query: KeysetQuery): Promise<KeysetPage<CategoryResponse>> {
    return listAll(this.categories, query, { order: { id: 'ASC' } }, (rows) => toDtos(CategoryResponse, rows));
  }

  async findOne(id: number): Promise<CategoryResponse> {
    const category = await findOrThrow(this.categories, id, CategoryNotFoundError);
    return toDto(CategoryResponse, category);
  }

  async update(id: number, { categoryName }: CategoryDto) {
    const { affected } = await this.categories.update(id, {
      categoryName: normalizeCategoryName(categoryName),
    });
    if (!affected) throw new CategoryNotFoundError(id);
    return this.findOne(id);
  }

  async remove(id: number): Promise<CategoryResponse> {
    const category = await findOrThrow(this.categories, id, CategoryNotFoundError);
    return toDto(CategoryResponse, await removeKeepingId(this.categories, category));
  }
}
