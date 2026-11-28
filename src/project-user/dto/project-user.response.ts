import { Expose, Type } from 'class-transformer';

import { PageMeta } from '../../common/pagination/page-query';
import { Gender } from '../domain/gender';

export class ProjectUserResponse {
  @Expose() id: number;
  @Expose() oib: string;
  @Expose() gender: Gender;
  @Expose() guardianName: string;
  @Expose() guardianSurname: string;
  @Expose() childName: string;
  @Expose() childSurname: string;
  @Expose() dateOfBirth: Date;
  @Expose() address: string;
  @Expose() city: string;
  @Expose() school: string;
  @Expose() mobilePhone: string;
  @Expose() email: string;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

/** A child's enrolment in one school year, as listed with the child. */
export class ProjectUserEnrolmentResponse {
  @Expose() id: number;
  @Expose() userId: number;
  @Expose() schoolYearId: number;
  @Expose() status: string;
  @Expose() sourceSystem: string;
  @Expose() protectionType: string;
  @Expose() dateOfEnrollment: Date;
  @Expose() createdAt: Date;
  @Expose() updatedAt: Date;
}

export class ProjectUserWithEnrolmentsResponse extends ProjectUserResponse {
  @Expose()
  @Type(() => ProjectUserEnrolmentResponse)
  studentOnSchoolYear: ProjectUserEnrolmentResponse[];
}

export class ProjectUserPage {
  @Type(() => ProjectUserWithEnrolmentsResponse)
  items: ProjectUserWithEnrolmentsResponse[];
  meta: PageMeta;
}
