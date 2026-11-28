import { IsEnum, IsOptional, IsString } from 'class-validator';

import { KeysetQuery } from '../../common/pagination/keyset';
import { OptionalQueryInt } from '../../common/validation/decorators';
import { ActivityStatus } from '../domain/activity-status';

export class ActivityListQuery extends KeysetQuery {
  /** Matches the activity name or its club's name or e-mail. */
  @IsOptional()
  @IsString()
  query?: string;

  @OptionalQueryInt()
  schoolYearId?: number;

  /** Leaves out the activities this enrolment already attends. */
  @OptionalQueryInt()
  studentOnSchoolYearId?: number;

  @IsOptional()
  @IsEnum(ActivityStatus)
  activityStatus?: ActivityStatus;
}
