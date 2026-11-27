import { InvalidRequestError, ResourceNotFoundError } from '../../common/errors/domain-error';

export class AttendanceNotFoundError extends ResourceNotFoundError {
  constructor(id: number | string) {
    super('attendance', id);
  }
}

export class SchoolYearMismatchError extends InvalidRequestError {
  constructor() {
    super(
      'school_year_mismatch',
      'The activity runs in a different school year than the enrolment',
    );
  }
}
