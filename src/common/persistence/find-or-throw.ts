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
