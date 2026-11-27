import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Response } from 'express';
import { FindManyOptions, FindOptionsOrder, FindOptionsWhere, MoreThan, Repository } from 'typeorm';

/** Rows returned by an unpaged list when the caller sends neither `limit` nor `cursor`. */
export const UNPAGED_ROW_CAP = 5000;
export const MAX_KEYSET_LIMIT = 500;
export const NEXT_CURSOR_HEADER = 'X-Next-Cursor';

/**
 * Optional keyset pagination for lists that used to return everything.
 * Without `limit` and `cursor` the response is the same array as before (capped at UNPAGED_ROW_CAP rows);
 * with them, rows come ordered by id and the next cursor is sent in the X-Next-Cursor header.
 */
export class KeysetQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_KEYSET_LIMIT)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cursor?: number;
}

export interface KeysetPage<T> {
  items: T[];
  nextCursor?: number;
}

export const isKeyset = ({ limit, cursor }: KeysetQuery) =>
  limit !== undefined || cursor !== undefined;

/** Find options for one keyset page; fetches one extra row to know whether another page follows. */
export function keysetFind<T extends { id: number }>(query: KeysetQuery) {
  const limit = query.limit ?? MAX_KEYSET_LIMIT;
  return {
    where: { id: MoreThan(query.cursor ?? 0) } as FindOptionsWhere<T>,
    order: { id: 'ASC' } as FindOptionsOrder<T>,
    take: limit + 1,
  };
}

export function toKeysetPage<T extends { id: number }>(
  rows: T[],
  query: KeysetQuery,
): KeysetPage<T> {
  const limit = query.limit ?? MAX_KEYSET_LIMIT;
  const items = rows.slice(0, limit);
  return { items, nextCursor: rows.length > limit ? items[items.length - 1].id : undefined };
}

/** Reads one list: legacy ordering (capped) by default, keyset pages when asked. */
export async function listAll<T extends { id: number }, R>(
  repository: Repository<T>,
  query: KeysetQuery,
  legacy: Pick<FindManyOptions<T>, 'order' | 'relations'>,
  map: (rows: T[]) => R[],
): Promise<KeysetPage<R>> {
  if (!isKeyset(query)) {
    const rows = await repository.find({ ...legacy, take: UNPAGED_ROW_CAP });
    return { items: map(rows) };
  }
  const rows = await repository.find({ relations: legacy.relations, ...keysetFind<T>(query) });
  const { items, nextCursor } = toKeysetPage(rows, query);
  return { items: map(items), nextCursor };
}

/** Sends the items as the body and the cursor, if any, as a header. */
export function respondWithPage<T>(response: Response, page: KeysetPage<T>): T[] {
  if (page.nextCursor !== undefined)
    response.setHeader(NEXT_CURSOR_HEADER, String(page.nextCursor));
  return page.items;
}
