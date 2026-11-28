import { Expose, Type } from 'class-transformer';

import { PageMeta } from '../../common/pagination/page-query';
import { ProjectUserResponse } from '../../project-user/dto/project-user.response';
import { SchoolYearResponse } from '../../school-year/dto/school-year.response';
import { Status } from '../domain/enrolment-status';
import { ProtectionType } from '../domain/protection-type';
import { SourceSystem } from '../domain/source-system';

export class StudentOnSchoolYearResponse {
  @Expose() id: number;
  @Expose() userId: number;
  @Expose() schoolYearId: number;
  @Expose() status: Status;
  @Expose() sourceSystem: SourceSystem;
  @Expose() protectionType: ProtectionType;
  @Expose() dateOfEnrollment: Date;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

export class StudentOnSchoolYearDetailResponse extends StudentOnSchoolYearResponse {
  @Expose()
  @Type(() => SchoolYearResponse)
  schoolYear: SchoolYearResponse;

  @Expose()
  @Type(() => ProjectUserResponse)
  user: ProjectUserResponse;
}

/** A child together with its enrolment status in the school year being listed. */
export class EnrolledUserResponse extends ProjectUserResponse {
  @Expose() schoolYearStatus: Status;
}

export class EnrolledUsersPage {
  @Type(() => EnrolledUserResponse)
  items: EnrolledUserResponse[];
  meta: PageMeta;
}
