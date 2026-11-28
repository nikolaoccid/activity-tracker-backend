import { UnauthenticatedError } from '../../common/errors/domain-error';

export class InvalidCredentialsError extends UnauthenticatedError {
  constructor() {
    super('Invalid username or password', 'invalid_credentials');
  }
}
