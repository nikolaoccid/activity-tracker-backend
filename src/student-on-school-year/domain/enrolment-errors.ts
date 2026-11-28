import { InvalidRequestError, ResourceNotFoundError } from '../../common/errors/domain-error';

export class EnrolmentNotFoundError extends ResourceNotFoundError {
  constructor(id: number | string) {
    super('school year enrolment', id);
  }
}

export class AlreadyEnrolledError extends InvalidRequestError {
  constructor() {
    super('already_enrolled', 'This child is already enrolled in that school year');
  }
}
