import { QueryFailedError } from 'typeorm';

import { MappedError } from './mapped-error';

/** Integrity violations are the caller's problem (409/400); anything else from the database is ours. */
export function fromQueryFailed(error: QueryFailedError): MappedError | undefined {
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
