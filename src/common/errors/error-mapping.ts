import { HttpException, HttpStatus } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

import { DomainError, ErrorKind } from './domain-error';

export interface MappedError {
  status: number;
  code: string;
  message: string;
  details?: string[];
  /** Unexpected failures are logged with their stack; expected ones are not. */
  unexpected: boolean;
}

const STATUS_BY_KIND: Record<ErrorKind, number> = {
  not_found: HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
  invalid: HttpStatus.BAD_REQUEST,
  unauthenticated: HttpStatus.UNAUTHORIZED,
  forbidden: HttpStatus.FORBIDDEN,
};

const CODE_BY_STATUS: Record<number, string> = {
  400: 'bad_request',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  413: 'payload_too_large',
  429: 'too_many_requests',
  503: 'service_unavailable',
};

function fromHttpException(error: HttpException): MappedError {
  const status = error.getStatus();
  const body = error.getResponse();
  const message =
    typeof body === 'string' ? body : (body as { message?: string | string[] }).message;
  const base = { status, unexpected: status >= 500 };

  if (Array.isArray(message)) {
    return { ...base, code: 'validation_failed', message: 'Validation failed', details: message };
  }
  return {
    ...base,
    code: CODE_BY_STATUS[status] ?? `http_${status}`,
    message: message ?? error.message,
  };
}

/** Integrity violations are the caller's problem (409/400); anything else from the database is ours. */
function fromQueryFailed(error: QueryFailedError): MappedError | undefined {
  const code = (error.driverError as { code?: string }).code;
  switch (code) {
    case '23505':
      return {
        status: 409,
        code: 'conflict',
        message: 'A record with the same unique value already exists',
        unexpected: false,
      };
    case '23503':
      return {
        status: 409,
        code: 'conflict',
        message:
          'The record is still referenced by other records, or references one that does not exist',
        unexpected: false,
      };
    case '23502':
    case '23514':
      return {
        status: 400,
        code: 'bad_request',
        message: 'The request violates a data constraint',
        unexpected: false,
      };
    default:
      return undefined;
  }
}

/** Errors raised by the HTTP layer itself (body parser: malformed JSON, body too large) carry a status. */
function isHttpLayerError(error: unknown): error is { status: number; message: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as { status?: unknown }).status === 'number' &&
    (error as { status: number }).status >= 400 &&
    (error as { status: number }).status < 500
  );
}

export function mapError(error: unknown): MappedError {
  if (error instanceof DomainError) {
    return {
      status: STATUS_BY_KIND[error.kind],
      code: error.code,
      message: error.message,
      details: error.details,
      unexpected: false,
    };
  }
  if (error instanceof HttpException) return fromHttpException(error);
  if (isHttpLayerError(error)) {
    return {
      status: error.status,
      code: CODE_BY_STATUS[error.status] ?? `http_${error.status}`,
      message: error.message,
      unexpected: false,
    };
  }
  if (error instanceof QueryFailedError) {
    const mapped = fromQueryFailed(error);
    if (mapped) return mapped;
  }
  return {
    status: 500,
    code: 'internal_error',
    message: 'Internal server error',
    unexpected: true,
  };
}
