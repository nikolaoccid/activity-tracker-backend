import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';

import { KeysetQuery } from '../../common/pagination/keyset';

export class EnrolmentListQuery extends KeysetQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  userId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  schoolYearId?: number;
}
