import { ResourceNotFoundError } from '../../common/errors/domain-error';

export class ProjectUserNotFoundError extends ResourceNotFoundError {
  constructor(id: number | string) {
    super('project user', id);
  }
}
