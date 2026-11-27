import { Expose, Type } from 'class-transformer';

import { ActivityStatus } from '../../activity/domain/activity-status';
import { ActivityResponse } from '../../activity/dto/activity.response';
import { ProjectAssociateResponse } from '../../project-associate/dto/project-associate.response';
import { StudentOnSchoolYearResponse } from '../../student-on-school-year/dto/student-on-school-year.response';

export class StudentOnActivityResponse {
  @Expose() id: number;
  @Expose() activityId: number;
  @Expose() studentOnSchoolYearId: number;
  @Expose() activityStatus: ActivityStatus;
  @Expose() actualActivityCost: number;
  @Expose() enrollmentDate: Date | null;
  @Expose() unenrollmentDate: Date | null;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

export class AttendedActivityResponse extends ActivityResponse {
  @Expose()
  @Type(() => ProjectAssociateResponse)
  projectAssociate: ProjectAssociateResponse;
}

export class StudentOnActivityDetailResponse extends StudentOnActivityResponse {
  @Expose()
  @Type(() => AttendedActivityResponse)
  activity: AttendedActivityResponse;

  @Expose()
  @Type(() => StudentOnSchoolYearResponse)
  studentOnSchoolYear: StudentOnSchoolYearResponse;
}
