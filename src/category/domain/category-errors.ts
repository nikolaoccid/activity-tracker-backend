import { ResourceNotFoundError } from '../../common/errors/domain-error';

export class CategoryNotFoundError extends ResourceNotFoundError {
  constructor(id: number | string) {
    super('category', id);
  }
}
