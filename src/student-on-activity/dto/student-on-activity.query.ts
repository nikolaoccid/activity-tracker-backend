import { KeysetQuery } from '../../common/pagination/keyset';
import { OptionalQueryInt } from '../../common/validation/decorators';

export class StudentOnActivityListQuery extends KeysetQuery {
  @OptionalQueryInt()
  studentOnSchoolYearId?: number;
}
