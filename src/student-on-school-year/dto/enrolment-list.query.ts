import { KeysetQuery } from '../../common/pagination/keyset';
import { OptionalQueryInt } from '../../common/validation/decorators';

export class EnrolmentListQuery extends KeysetQuery {
  @OptionalQueryInt()
  userId?: number;

  @OptionalQueryInt()
  schoolYearId?: number;
}
