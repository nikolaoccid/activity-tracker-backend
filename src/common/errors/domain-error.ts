/**
 * What went wrong, in domain terms. Services throw these; the global exception
 * filter is the only place that knows how a kind maps to an HTTP status.
 */
export type ErrorKind = 'not_found' | 'conflict' | 'invalid' | 'unauthenticated' | 'forbidden';

export abstract class DomainError extends Error {
  /** Stable, machine-readable identifier. Clients may branch on it. */
  abstract readonly code: string;
  abstract readonly kind: ErrorKind;

  constructor(
    message: string,
    readonly details?: string[],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export abstract class ResourceNotFoundError extends DomainError {
  readonly kind = 'not_found';

  constructor(
    readonly resource: string,
    id: number | string,
  ) {
    super(`${resource} ${id} was not found`);
  }

  get code() {
    return `${this.resource.replace(/\s+/g, '_')}_not_found`;
  }
}

export class InvalidRequestError extends DomainError {
  readonly kind = 'invalid';

  constructor(
    readonly code: string,
    message: string,
    details?: string[],
  ) {
    super(message, details);
  }
}

export class ConflictError extends DomainError {
  readonly kind = 'conflict';

  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export class UnauthenticatedError extends DomainError {
  readonly kind = 'unauthenticated';

  constructor(
    message = 'Authentication is required',
    readonly code = 'unauthenticated',
  ) {
    super(message);
  }
}

export class ForbiddenError extends DomainError {
  readonly kind = 'forbidden';
  readonly code = 'forbidden';

  constructor(message = 'You are not allowed to do this') {
    super(message);
  }
}
