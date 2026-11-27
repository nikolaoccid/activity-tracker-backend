import { ResourceNotFoundError } from '../../common/errors/domain-error';

export class ActivityNotFoundError extends ResourceNotFoundError {
  constructor(id: number | string) {
    super('activity', id);
  }
}
