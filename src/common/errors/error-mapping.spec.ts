import { BadRequestException, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

import {
  ConflictError,
  DomainError,
  ForbiddenError,
  InvalidRequestError,
  ResourceNotFoundError,
  UnauthenticatedError,
} from './domain-error';
import { mapError } from './error-mapping';

class WidgetNotFoundError extends ResourceNotFoundError {
  constructor(id: number) {
    super('widget', id);
  }
}

function queryFailed(code: string) {
  return new QueryFailedError('INSERT ...', [], Object.assign(new Error('db'), { code }));
}

describe('mapError', () => {
  it.each([
    [new WidgetNotFoundError(4), 404, 'widget_not_found'],
    [new ConflictError('already_there', 'x'), 409, 'already_there'],
    [new InvalidRequestError('bad_thing', 'x'), 400, 'bad_thing'],
    [new UnauthenticatedError(), 401, 'unauthenticated'],
    [new ForbiddenError(), 403, 'forbidden'],
  ] as [DomainError, number, string][])('maps %s to %i %s', (error, status, code) => {
    expect(mapError(error)).toMatchObject({ status, code, unexpected: false });
  });

  it('keeps the message of a domain error', () => {
    expect(mapError(new WidgetNotFoundError(4)).message).toBe('widget 4 was not found');
  });

  it('turns validation failures into one code with the field problems as details', () => {
    const mapped = mapError(
      new BadRequestException(['email must be an email', 'name should not be empty']),
    );

    expect(mapped).toEqual({
      status: 400,
      code: 'validation_failed',
      message: 'Validation failed',
      details: ['email must be an email', 'name should not be empty'],
      unexpected: false,
    });
  });

  it('maps other framework exceptions by status', () => {
    expect(mapError(new NotFoundException('Cannot GET /x'))).toMatchObject({
      status: 404,
      code: 'not_found',
      message: 'Cannot GET /x',
    });
  });

  it.each([
    ['23505', 409],
    ['23503', 409],
    ['23502', 400],
  ])('maps database integrity error %s to %i', (pgCode, status) => {
    expect(mapError(queryFailed(pgCode))).toMatchObject({ status, unexpected: false });
  });

  it('does not leak other database errors', () => {
    expect(mapError(queryFailed('42P01'))).toEqual({
      status: 500,
      code: 'internal_error',
      message: 'Internal server error',
      unexpected: true,
    });
  });

  it('hides the details of anything unknown', () => {
    const mapped = mapError(new Error('secret connection string'));

    expect(mapped).toMatchObject({
      status: 500,
      message: 'Internal server error',
      unexpected: true,
    });
  });
});

describe('mapError for errors raised by the HTTP layer', () => {
  it('keeps the client error status of body-parser errors', () => {
    const tooLarge = Object.assign(new Error('request entity too large'), { status: 413 });

    expect(mapError(tooLarge)).toEqual({
      status: 413,
      code: 'payload_too_large',
      message: 'request entity too large',
      unexpected: false,
    });
  });

  it('does not trust a server-error status coming from outside', () => {
    const upstream = Object.assign(new Error('boom'), { status: 502 });

    expect(mapError(upstream)).toMatchObject({ status: 500, code: 'internal_error' });
  });
});
