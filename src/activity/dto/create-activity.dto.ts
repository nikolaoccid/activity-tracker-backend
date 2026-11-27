import { IsEnum, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

import { ActivityStatus } from '../domain/activity-status';

export class CreateActivityDto {
  @IsNotEmpty()
  @IsString()
  activityName: string;

  @IsInt()
  @Min(0)
  activityPrice: number;

  @IsEnum(ActivityStatus)
  activityStatus: ActivityStatus;

  @IsInt()
  projectAssociateId: number;

  @IsInt()
  schoolYearId: number;
}
