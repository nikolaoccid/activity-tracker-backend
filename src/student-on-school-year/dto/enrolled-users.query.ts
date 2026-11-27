import { IsEnum, IsIn, IsOptional } from 'class-validator';

import { PageQuery } from '../../common/pagination/page-query';
import { Status } from '../domain/enrolment-status';

export class EnrolledUsersQuery extends PageQuery {
  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @IsOptional()
  @IsIn(['dateOfEnrollment'])
  sortBy?: 'dateOfEnrollment';
}
