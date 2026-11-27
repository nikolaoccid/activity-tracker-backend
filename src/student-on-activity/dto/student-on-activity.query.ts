import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';

import { KeysetQuery } from '../../common/pagination/keyset';

export class StudentOnActivityListQuery extends KeysetQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  studentOnSchoolYearId?: number;
}
