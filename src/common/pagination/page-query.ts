import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { FindManyOptions, ObjectLiteral, Repository } from 'typeorm';

export const MAX_PAGE_SIZE = 100;

/** `?query=&page=1&limit=10`: the page-number pagination the list screens use. */
export class PageQuery {
  @IsOptional()
  @IsString()
  query?: string = '';

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  limit: number = 10;
}

export class PageMeta {
  totalItems: number;
  itemCount: number;
  itemsPerPage: number;
  totalPages: number;
  currentPage: number;
}

/** One page of a repository query, with the counts the list screens show. */
export async function pageOf<Entity extends ObjectLiteral>(
  repository: Repository<Entity>,
  { page, limit }: Pick<PageQuery, 'page' | 'limit'>,
  options: FindManyOptions<Entity> = {},
): Promise<{ items: Entity[]; meta: PageMeta }> {
  const [items, totalItems] = await repository.findAndCount({ ...options, skip: (page - 1) * limit, take: limit });
  return {
    items,
    meta: {
      totalItems,
      itemCount: items.length,
      itemsPerPage: limit,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page,
    },
  };
}
