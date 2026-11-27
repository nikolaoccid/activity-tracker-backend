import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsInt, IsOptional, Min } from 'class-validator';

import { ActivityStatus } from '../../activity/domain/activity-status';

export class CreateStudentOnActivityDto {
  @IsInt()
  activityId: number;

  @IsInt()
  studentOnSchoolYearId: number;

  @IsEnum(ActivityStatus)
  activityStatus: ActivityStatus;

  @IsInt()
  @Min(0)
  actualActivityCost: number;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  enrollmentDate?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  unenrollmentDate?: Date;
}
