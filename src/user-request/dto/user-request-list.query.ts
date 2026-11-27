import { KeysetQuery } from '../../common/pagination/keyset';
import { OptionalQueryInt } from '../../common/validation/decorators';

export class UserRequestListQuery extends KeysetQuery {
  @OptionalQueryInt()
  studentOnSchoolYearId?: number;

  @OptionalQueryInt()
  studentOnActivityId?: number;
}
