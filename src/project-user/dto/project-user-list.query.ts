import { PageQuery } from '../../common/pagination/page-query';
import { OptionalQueryInt } from '../../common/validation/decorators';

export class ProjectUserListQuery extends PageQuery {
  /** With a query text: also match children attending activities that run in this school year. */
  @OptionalQueryInt()
  schoolYearId?: number;
}
