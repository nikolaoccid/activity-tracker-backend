/** Update bodies may repeat the id; it must never be written, the path decides which row changes. */
export function omitId<T extends { id?: number }>(dto: T): Omit<T, 'id'> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- destructured only to leave it out
  const { id, ...changes } = dto;
  return changes;
}
