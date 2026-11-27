import { ResourceNotFoundError } from '../../common/errors/domain-error';

export class UserRequestNotFoundError extends ResourceNotFoundError {
  constructor(id: number | string) {
    super('user request', id);
  }
}
