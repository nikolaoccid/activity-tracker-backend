import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';

import { PageQuery } from '../../common/pagination/page-query';

export class ProjectUserListQuery extends PageQuery {
  /** With a query text: also match children attending activities that run in this school year. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  schoolYearId?: number;
}
