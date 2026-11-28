import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { IPaginationMeta } from 'nestjs-typeorm-paginate';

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

/** nestjs-typeorm-paginate marks some meta fields optional; with counting on they are always there. */
export function toPageMeta(meta: IPaginationMeta): PageMeta {
  return {
    totalItems: meta.totalItems ?? meta.itemCount,
    itemCount: meta.itemCount,
    itemsPerPage: meta.itemsPerPage,
    totalPages: meta.totalPages ?? 1,
    currentPage: meta.currentPage,
  };
}
