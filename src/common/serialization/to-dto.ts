import { ClassConstructor, plainToInstance } from 'class-transformer';

/**
 * Copies only the properties a response class declares with @Expose() (nested
 * classes via @Type), so ORM entities never reach the wire as they are.
 */
export function toDto<T>(cls: ClassConstructor<T>, source: object): T;
export function toDto<T>(cls: ClassConstructor<T>, source: null | undefined): undefined;
export function toDto<T>(
  cls: ClassConstructor<T>,
  source: object | null | undefined,
): T | undefined;
export function toDto<T>(
  cls: ClassConstructor<T>,
  source: object | null | undefined,
): T | undefined {
  if (!source) return undefined;
  return plainToInstance(cls, source, { excludeExtraneousValues: true });
}

export function toDtos<T>(cls: ClassConstructor<T>, sources: object[]): T[] {
  return sources.map((source) => toDto(cls, source));
}
