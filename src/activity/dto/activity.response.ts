import { Expose, Type } from 'class-transformer';

import { ProjectAssociateResponse } from '../../project-associate/dto/project-associate.response';
import { SchoolYearResponse } from '../../school-year/dto/school-year.response';
import { ActivityStatus } from '../domain/activity-status';

export class ActivityResponse {
  @Expose() id: number;
  @Expose() activityName: string;
  @Expose() activityPrice: number;
  @Expose() activityStatus: ActivityStatus;
  @Expose() projectAssociateId: number;
  @Expose() schoolYearId: number;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

export class ActivityDetailResponse extends ActivityResponse {
  @Expose()
  @Type(() => ProjectAssociateResponse)
  projectAssociate: ProjectAssociateResponse;

  @Expose()
  @Type(() => SchoolYearResponse)
  schoolYear: SchoolYearResponse;
}
