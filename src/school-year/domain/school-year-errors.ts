import { InvalidRequestError, ResourceNotFoundError } from '../../common/errors/domain-error';

export class SchoolYearNotFoundError extends ResourceNotFoundError {
  constructor(id: number | string) {
    super('school year', id);
  }
}

export class InvalidSchoolYearError extends InvalidRequestError {
  constructor() {
    super(
      'invalid_school_year',
      'A school year must end the year after it starts and start in 2010 or later',
    );
  }
}
