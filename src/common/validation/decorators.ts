import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';

/** An optional whole number that arrives as text in a query string. */
export const OptionalQueryInt = () =>
  applyDecorators(
    IsOptional(),
    Type(() => Number),
    IsInt(),
  );

/** Update bodies may repeat the row id; it is accepted for old clients and never written. */
export const IgnoredBodyId = () => applyDecorators(IsOptional(), IsInt());
