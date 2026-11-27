import { ResourceNotFoundError } from '../../common/errors/domain-error';

export class ProjectAssociateNotFoundError extends ResourceNotFoundError {
  constructor(id: number | string) {
    super('project associate', id);
  }
}
