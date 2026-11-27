import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';

import { KeysetQuery } from '../../common/pagination/keyset';
import { ActivityStatus } from '../domain/activity-status';

export class ActivityListQuery extends KeysetQuery {
  /** Matches the activity name or its club's name or e-mail. */
  @IsOptional()
  @IsString()
  query?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  schoolYearId?: number;

  /** Leaves out the activities this enrolment already attends. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  studentOnSchoolYearId?: number;

  @IsOptional()
  @IsEnum(ActivityStatus)
  activityStatus?: ActivityStatus;
}
