import { FindOptionsRelations, ObjectLiteral, Repository } from 'typeorm';

/** The row with this id, or the module's own not-found error. */
export async function findOrThrow<T extends ObjectLiteral & { id: number }>(
  repository: Repository<T>,
  id: number,
  notFound: new (id: number) => Error,
  relations?: string[] | FindOptionsRelations<T>,
): Promise<T> {
  const row = await repository.findOne({
    where: { id } as never,
    relations: relations as never,
  });
  if (!row) throw new notFound(id);
  return row;
}

/** Deletes the row and returns it still carrying its id (TypeORM clears the id of a removed entity). */
export async function removeKeepingId<T extends ObjectLiteral & { id: number }>(
  repository: Repository<T>,
  row: T,
): Promise<T> {
  const { id } = row;
  return Object.assign(await repository.remove(row), { id });
}
